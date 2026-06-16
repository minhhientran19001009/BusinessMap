const fs = require('fs');
const http = require('https');

async function getOSMID(query) {
    return new Promise((resolve) => {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
        const options = {
            headers: {
                'User-Agent': 'JobMapBoundaryFetcher/1.0'
            }
        };
        http.get(url, options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    if (json.length > 0) {
                        resolve({
                            name: query,
                            osm_id: json[0].osm_id,
                            osm_type: json[0].osm_type,
                            display_name: json[0].display_name
                        });
                    } else {
                        resolve({ name: query, error: 'Not found' });
                    }
                } catch (e) {
                    resolve({ name: query, error: 'JSON Parse Error' });
                }
            });
        }).on('error', (e) => {
            resolve({ name: query, error: e.message });
        });
    });
}

function extractUnits() {
    const data = fs.readFileSync('dist/administrative_units.csv', 'utf-8');
    const lines = data.split('\n');
    const units = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(',');
        if (cols.length < 3) continue;
        // Formula: [Tên đơn vị] + "Ninh Bình, Việt Nam"
        units.push(`${cols[2]}, Ninh Bình, Việt Nam`);
    }
    return units;
}

async function run() {
    const units = extractUnits();
    const results = [];
    console.log(`Starting lookup for ${units.length} units...`);
    
    // We do sequential requests to avoid rate limiting
    for (let i = 0; i < units.length; i++) {
        console.log(`[${i+1}/${units.length}] Searching ${units[i]}...`);
        const res = await getOSMID(units[i]);
        results.push(res);
        // Wait 1 second between requests
        await new Promise(r => setTimeout(r, 1000));
    }
    
    fs.writeFileSync('scratch/osm_ids.json', JSON.stringify(results, null, 2));
    console.log('Done! Results saved to scratch/osm_ids.json');
}

run();
