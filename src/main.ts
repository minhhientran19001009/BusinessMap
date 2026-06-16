import './style.css'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import Swiper from 'swiper'
import { Navigation, Pagination } from 'swiper/modules'
// @ts-ignore
import 'swiper/css'
// @ts-ignore
import 'swiper/css/navigation'
import 'leaflet-routing-machine'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'

import type { Place, AdminUnit } from './types';
import { initWeatherWidget } from './services/weather';

// Core Module
class MapApp {
  private map: L.Map
  private markers: L.Marker[] = []
  private places: Place[] = []
  private adminUnits: AdminUnit[] = []
  private boundaryLayer: L.FeatureGroup = L.featureGroup()
  private boundaries: Record<string, any> = {}
  private locationLayer: L.LayerGroup = L.layerGroup()
  private searchLayer: L.LayerGroup = L.layerGroup()
  private clusterGroup: any
  private baseLayers: Record<string, L.TileLayer> = {}
  private currentBase: string = 'cleanmap'

  // Selection State
  private selectionMarker: L.Marker | null = null
  private currentPlace: Place | null = null

  constructor() {
    this.map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      // Smooth zoom settings
      zoomAnimation: true,
      zoomAnimationThreshold: 4,
      zoomSnap: 0.25,          // fractional zoom levels = smoother
      zoomDelta: 0.5,          // smaller step per scroll tick
      wheelPxPerZoomLevel: 80, // more pixels needed per level = gentler
      wheelDebounceTime: 20    // lower debounce = more responsive
    }).setView([20.54, 105.93], 11)

    this.initBaseLayer()
    initWeatherWidget()
    this.initPlaces()
    this.initSwiper()
    this.initAdminData()
    this.initBoundaryData()
    this.initSearch()
    this.initLayerSwitcher()
    this.initEventListeners()
    this.updateZoomPercent()

    // Init Marker Cluster Group
    this.initClusterGroup()

    // Add layers to map
    this.boundaryLayer.addTo(this.map)
    this.locationLayer.addTo(this.map)
    this.searchLayer.addTo(this.map)
    this.clusterGroup.addTo(this.map)
    this.initTour()
  }

  private initBaseLayer() {
    // 1. OpenStreetMap
    this.baseLayers.osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    })

    // 2. Google Satellite
    this.baseLayers.satellite = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // 3. Google Roadmap
    this.baseLayers.roadmap = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // 4. Google Roadmap (Clean - No POIs/Labels)
    this.baseLayers.cleanmap = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&apistyle=s.t%3A2%7Cp.v%3Aoff', {
      maxZoom: 20,
      attribution: '© Google Maps'
    })

    // Add default
    this.baseLayers.cleanmap.addTo(this.map)
  }

  // Removed custom routing logic.


  private initLayerSwitcher() {
    const switcher = document.getElementById('layer-switcher')
    const toggleBtn = document.getElementById('layer-toggle')
    const menu = document.getElementById('layer-menu')
    const options = document.querySelectorAll('.layer-option')
    const currentThumb = document.getElementById('current-layer-thumb')

    if (!toggleBtn || !menu || !currentThumb) return

    const updateOptions = () => {
      options.forEach(opt => {
        const type = opt.getAttribute('data-layer')
        if (type === this.currentBase) {
          (opt as HTMLElement).classList.add('hidden')
        } else {
          (opt as HTMLElement).classList.remove('hidden')
        }
      })
    }

    // Toggle dropdown
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      updateOptions()
      menu.classList.toggle('open')
    })

    // Click outside to close
    document.addEventListener('click', (e) => {
      if (!switcher?.contains(e.target as Node)) {
        menu.classList.remove('open')
      }
    })

    // Handle selection
    options.forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation()
        const type = opt.getAttribute('data-layer')
        if (!type || !this.baseLayers[type] || type === this.currentBase) {
          menu.classList.remove('open')
          return
        }

        // Switch map layer
        this.map.removeLayer(this.baseLayers[this.currentBase])
        this.baseLayers[type].addTo(this.map)
        this.currentBase = type

        // Update main button UI
        currentThumb.innerHTML = opt.innerHTML

        // Update visibility of options
        updateOptions()

        // Close menu
        menu.classList.remove('open')
      })
    })

    // Initial run
    updateOptions()
  }


  private createCustomIcon(name: string, countryCode?: string) {
    const flagUrl = countryCode
      ? `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`
      : 'https://flagcdn.com/w80/un.png';

    const zoom = this.map ? this.map.getZoom() : 13;

    if (zoom <= 12) {
      return L.divIcon({
        html: `
          <div class="w-8 h-8 rounded-full bg-[#F27024] border-2 border-white shadow-lg flex items-center justify-center text-white font-bold text-sm">
            1
          </div>
        `,
        className: 'custom-cluster-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
    }

    return L.divIcon({
      className: 'bg-transparent border-none',
      html: `
        <div class="flex flex-col items-center group cursor-pointer">
          <!-- Static Marker -->
          
          <div class="relative flex flex-col items-center transform transition-all duration-500 group-hover:-translate-y-2 group-hover:scale-110">
            <!-- Rectangular Flag Bubble -->
            <div class="w-11 h-7 rounded-md overflow-hidden shadow-lg border-[2px] border-white relative z-10 bg-white flex items-center justify-center ring-2 ring-black/5">
               <img src="${flagUrl}" class="w-full h-full object-cover scale-110" alt="${countryCode}">
            </div>
            
            <!-- Small Stem -->
            <div class="w-0.5 h-2 bg-gradient-to-b from-white to-transparent shadow-sm"></div>
          </div>

          <!-- Glassmorphism Label -->
          <div class="relative mt-0.5">
            <div class="absolute inset-0 bg-gradient-to-r from-[#F27024] to-[#ff9d5c] rounded-xl blur-md opacity-10 group-hover:opacity-30 transition-opacity"></div>
            <div class="relative bg-white/95 backdrop-blur-sm px-3 py-1 rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.1)] border border-white/50 whitespace-nowrap transition-all group-hover:bg-[#F27024] group-hover:border-orange-400 pointer-events-none">
              <span class="text-[11px] font-extrabold tracking-tight text-slate-800 group-hover:text-white transition-colors">
                ${name}
              </span>
            </div>
          </div>

          <!-- Bottom Dot (FPT Orange) -->
          <div class="w-1.5 h-1.5 bg-[#F27024] rounded-full mt-1 shadow-[0_0_8px_rgba(242,112,36,0.8)] border border-white"></div>
        </div>
      `,
      iconSize: [140, 90],
      iconAnchor: [70, 80]
    })
  }

  private async initPlaces() {
    const listContainer = document.getElementById('places-list')
    if (!listContainer) return

    try {
      const response = await fetch('http://127.0.0.1:8005/api/companies');
      const companies = await response.json();
      this.places = []; // Clear previous data

      companies.forEach((company: any) => {
        const place: Place = {
          id: company.id,
          name: company.name,
          lat: company.lat,
          lng: company.lng,
          desc: company.industry || 'Thông tin doanh nghiệp',
          img: company.image 
            ? (company.image.startsWith('http') ? company.image : `http://127.0.0.1:8005${company.image}`)
            : 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop',
          category: company.country_name || 'Quốc tế',
          address: company.address,
          phone: company.phone,
          taxCode: company.tax_code,
          email: company.email,
          website: company.website,
          representative: company.representative,
          industry: company.industry,
          adminUnitId: company.administrative_unit_id,
          countryCode: company.flag_code
        };
        this.places.push(place);

        // Add Marker
        const marker = L.marker([place.lat, place.lng], {
          icon: this.createCustomIcon(place.name, place.countryCode),
          // @ts-ignore
          place: place
        })
          .on('click', () => {
            this.map.flyTo([place.lat, place.lng], 15)
            this.showDetail(place)
          })
        this.clusterGroup.addLayer(marker)
        this.markers.push(marker)

        // Add Card to Carousel
        const slide = document.createElement('div')
        slide.className = 'swiper-slide'
        slide.style.width = 'auto'
        slide.innerHTML = `
          <div class="flex-shrink-0 w-44 h-28 rounded-2xl overflow-hidden relative group cursor-pointer shadow-md transition-transform hover:-translate-y-1 border border-white/20">
            <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src="${place.img}" alt="${place.name}">
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div class="absolute bottom-2 left-3 right-3 flex flex-col pointer-events-none">
              <span class="text-orange-400 text-[9px] uppercase font-bold tracking-wider mb-0.5" style="text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${place.category}</span>
              <p class="text-white text-[11px] font-bold leading-tight drop-shadow-md">${place.name}</p>
            </div>
          </div>
        `
        slide.onclick = () => {
          this.map.flyTo([place.lat, place.lng], 15)
          this.showDetail(place)
        }
        listContainer.appendChild(slide)
      });

      // Re-init swiper after adding slides
      this.initSwiper()

    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  }

  private initSwiper() {
    new Swiper('#hot-places-swiper', {
      modules: [Navigation, Pagination],
      slidesPerView: 'auto',
      spaceBetween: 16,
      freeMode: true,
      grabCursor: true
    })
  }

  private removeAccents(str: string): string {
    return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  }

  private initSearch() {
    const input = document.getElementById('search-input') as HTMLInputElement
    const resultsContainer = document.getElementById('search-results')
    if (!input || !resultsContainer) return

    let debounceTimer: any

    input.oninput = () => {
      clearTimeout(debounceTimer)
      const query = input.value.trim()

      if (query.length < 2) {
        resultsContainer.innerHTML = ''
        resultsContainer.classList.add('hidden')
        resultsContainer.classList.remove('flex')
        return
      }

      debounceTimer = setTimeout(async () => {
        const normalizedQuery = this.removeAccents(query.toLowerCase())

        // 1. Filter local Companies (this.places)
        const matchedPlaces = this.places.filter((p: Place) =>
          this.removeAccents(p.name.toLowerCase()).includes(normalizedQuery)
        )

        // 2. Filter local Admin Units
        const matchedUnits = this.adminUnits.filter(u =>
          this.removeAccents(u.name.toLowerCase()).includes(normalizedQuery)
        )

        // 3. Optional: Search external via Nominatim (limited to Vietnam/Ha Nam)
        let externalResults: any[] = []
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Hà Nam, Việt Nam')}&limit=3`)
          externalResults = await res.json()
        } catch (e) {
          console.error('Nominatim error:', e)
        }

        this.renderSearchResults(matchedPlaces, matchedUnits, externalResults)
      }, 300)
    }

    // Close results when clicking outside
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target as Node) && !resultsContainer.contains(e.target as Node)) {
        resultsContainer.classList.add('hidden')
        resultsContainer.classList.remove('flex')
      }
    })
  }

  private renderSearchResults(places: Place[], units: AdminUnit[], external: any[]) {
    const resultsContainer = document.getElementById('search-results')
    if (!resultsContainer) return

    resultsContainer.innerHTML = ''

    if (places.length === 0 && units.length === 0 && external.length === 0) {
      resultsContainer.innerHTML = '<div class="p-4 text-xs text-slate-400 text-center italic">Không tìm thấy địa điểm nào</div>'
      resultsContainer.classList.remove('hidden')
      resultsContainer.classList.add('flex')
      return
    }

    const addItem = (title: string, subtitle: string, iconOrImg: string, onClick: () => void) => {
      const item = document.createElement('div')
      item.className = 'search-item'

      const isImg = iconOrImg.startsWith('http')
      const visualHtml = isImg
        ? `<img src="${iconOrImg}" class="search-img" alt="${title}">`
        : `<span class="material-symbols-outlined text-[#F27024] text-xl">${iconOrImg}</span>`

      item.innerHTML = `
        ${visualHtml}
        <div class="flex flex-col">
          <span class="item-title">${title}</span>
          <span class="item-subtitle">${subtitle}</span>
        </div>
      `
      item.onclick = onClick
      resultsContainer.appendChild(item)
    }

    // Render Monuments
    places.forEach(p => {
      addItem(p.name, p.category, p.img, () => {
        this.map.flyTo([p.lat, p.lng], 15)
        this.showDetail(p)
        resultsContainer.classList.add('hidden')
      })
    })

    // Render Admin Units
    units.forEach(u => {
      addItem(u.name, `${u.type}`, 'distance', () => {
        this.showBoundary(u)
        resultsContainer.classList.add('hidden')
      })
    })

    // Render External Addresses
    external.forEach(ex => {
      // Avoid duplicates if already in local
      const name = ex.display_name.split(',')[0]
      if (places.some(p => p.name === name) || units.some(u => u.name === name)) return

      addItem(name, ex.display_name, 'location_on', () => {
        const lat = parseFloat(ex.lat)
        const lon = parseFloat(ex.lon)
        this.map.flyTo([lat, lon], 16)

        // Add temporary marker
        this.searchLayer.clearLayers()
        L.marker([lat, lon], {
          icon: L.divIcon({
            className: '',
            html: '<div class="w-4 h-4 bg-primary border-2 border-white rounded-full shadow-lg"></div>',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
          })
        }).addTo(this.searchLayer)

        resultsContainer.classList.add('hidden')
      })
    })

    resultsContainer.classList.remove('hidden')
    resultsContainer.classList.add('flex')
  }

  // Load boundary GeoJSON data from API once on start
  private async initBoundaryData() {
    try {
      const response = await fetch('http://127.0.0.1:8005/api/administrative-units');
      const data = await response.json();

      this.adminUnits = data.map((item: any) => ({
        id: item.id,
        name: item.name,
        type: item.type,
        lat: item.lat,
        lng: item.lng
      }));

      // Map boundaries by name for quick lookup
      data.forEach((item: any) => {
        if (item.boundary) {
          this.boundaries[item.name] = item.boundary;
        }
      });

      console.log(`Administrative units loaded: ${this.adminUnits.length}`);
      this.populateWardSelect();
    } catch (e) {
      console.warn('Could not load administrative data:', e);
    }
  }

  // Show the boundary polygon for a selected admin unit
  private showBoundary(unit: AdminUnit) {
    // Remove previous boundary
    this.boundaryLayer.clearLayers();

    const feature = this.boundaries[unit.name];

    if (feature && (feature.geometry?.type === 'Polygon' || feature.geometry?.type === 'MultiPolygon')) {
      // Draw exact polygon boundary from GeoJSON data
      const geoLayer = L.geoJSON(feature, {
        style: {
          color: '#F27024',
          weight: 3,
          dashArray: '10, 10',
          fillColor: '#F27024',
          fillOpacity: 0.06
        }
      }).addTo(this.boundaryLayer);

      // Zoom to fit the full boundary
      this.map.fitBounds(geoLayer.getBounds(), {
        padding: [50, 50],
        animate: true,
        duration: 1.2
      });
    } else {
      // Fallback: draw dashed circle when no polygon data exists
      const approxRadius = 3500; // ~3.5km radius, typical for a Vietnamese commune
      L.circle([unit.lat, unit.lng], {
        radius: approxRadius,
        color: '#F27024',
        weight: 3,
        dashArray: '10, 10',
        fillColor: '#F27024',
        fillOpacity: 0.06,
        interactive: false
      }).addTo(this.boundaryLayer);

      this.map.flyTo([unit.lat, unit.lng], 13, {
        animate: true,
        duration: 1.5,
        easeLinearity: 0.25
      });
    }
  }


  private async initAdminData() {
    // Consolidated into initBoundaryData
  }

  private populateWardSelect() {
    const listEl = document.getElementById('dropdown-list')
    const dropdown = document.getElementById('ward-dropdown')
    const label = document.getElementById('dropdown-label')
    if (!listEl || !dropdown || !label) return
    // Clear list first
    listEl.innerHTML = ''

    // Add 'All' option
    const allItem = document.createElement('div')
    allItem.className = 'dropdown-item selected'
    allItem.textContent = 'Tất cả Phường'
    allItem.onclick = (e) => {
      e.stopPropagation()
      label.textContent = 'Tất cả Phường'
      document.querySelectorAll('.dropdown-item').forEach(el => el.classList.remove('selected'))
      allItem.classList.add('selected')
      this.boundaryLayer.clearLayers()
      this.map.flyTo([20.54, 105.93], 11, {
        animate: true,
        duration: 1.8,
        easeLinearity: 0.2
      })
      this.filterByWard(null)
      dropdown.classList.remove('open')
    }
    listEl.appendChild(allItem);

    // Sort and populate
    const sortedUnits = [...this.adminUnits].sort((a, b) => a.name.localeCompare(b.name));
    sortedUnits.forEach(u => {
      const item = document.createElement('div')
      item.className = 'dropdown-item'
      item.textContent = `${u.name} (${u.type})`
      item.onclick = (e) => {
        e.stopPropagation()
        label.textContent = u.name
        document.querySelectorAll('.dropdown-item').forEach(el => el.classList.remove('selected'))
        item.classList.add('selected')
        this.showBoundary(u)
        this.filterByWard(u.id)
        dropdown.classList.remove('open')
      }
      listEl.appendChild(item)
    })

    // Remove initial hidden class (FOUC prevention)
    listEl.classList.remove('hidden')

    // Dropdown toggle
    dropdown.addEventListener('click', (e) => {
      e.stopPropagation()
      dropdown.classList.toggle('open')
    })

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target as Node)) {
        dropdown.classList.remove('open')
      }
    })
  }

  private filterByWard(unitId: number | null) {
    const statsPanel = document.getElementById('stats-panel');
    const statsWardName = document.getElementById('stats-ward-name');
    const statsTotal = document.getElementById('stats-total');
    const statsCountries = document.getElementById('stats-countries');

    if (unitId) {
      const selectedUnit = this.adminUnits.find(u => u.id === unitId);
      if (statsWardName) statsWardName.textContent = selectedUnit ? `${selectedUnit.name} (${selectedUnit.type})` : 'Khu vực';
      if (statsPanel) statsPanel.classList.remove('translate-x-[-120%]');
    } else {
      if (statsPanel) statsPanel.classList.add('translate-x-[-120%]');
    }

    // 1. Filter Markers and Calculate Stats
    this.clusterGroup.clearLayers()
    const filteredPlaces: Place[] = [];
    const countryStats: Record<string, { count: number, flag: string }> = {};

    this.markers.forEach(marker => {
      // @ts-ignore
      const place = marker.options.place as Place
      if (!unitId || place.adminUnitId === unitId) {
        this.clusterGroup.addLayer(marker)
        filteredPlaces.push(place)

        // Calculate Country Stats
        const country = place.category || 'Quốc tế';
        if (!countryStats[country]) {
          countryStats[country] = { count: 0, flag: place.countryCode || 'un' };
        }
        countryStats[country].count++;
      }
    })

    // Update UI Stats
    if (statsTotal) statsTotal.textContent = filteredPlaces.length.toString();
    if (statsCountries) {
      statsCountries.innerHTML = '';
      Object.entries(countryStats).forEach(([name, data]) => {
        const item = document.createElement('div');
        item.className = 'flex items-center justify-between p-3 bg-white/50 rounded-2xl border border-white/40 shadow-sm transition-all hover:bg-white/80 cursor-default';
        item.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="https://flagcdn.com/w40/${data.flag.toLowerCase()}.png" class="w-6 h-4 object-cover rounded shadow-sm" alt="${name}">
            <span class="text-sm font-bold text-slate-700">${name}</span>
          </div>
          <span class="text-base font-black text-[#F27024]">${data.count}</span>
        `;
        statsCountries.appendChild(item);
      });
    }

    // 2. Filter Carousel
    const listContainer = document.getElementById('places-list')
    if (!listContainer) return
    listContainer.innerHTML = ''

    this.places.forEach(place => {
      if (!unitId || place.adminUnitId === unitId) {
        const slide = document.createElement('div')
        slide.className = 'swiper-slide'
        slide.style.width = 'auto'
        slide.innerHTML = `
          <div class="flex-shrink-0 w-44 h-28 rounded-2xl overflow-hidden relative group cursor-pointer shadow-md transition-transform hover:-translate-y-1 border border-white/20">
            <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src="${place.img}" alt="${place.name}">
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div class="absolute bottom-2 left-3 right-3 flex flex-col pointer-events-none">
              <span class="text-orange-400 text-[9px] uppercase font-bold tracking-wider mb-0.5" style="text-shadow: 0 1px 2px rgba(0,0,0,0.8);">${place.category}</span>
              <p class="text-white text-[11px] font-bold leading-tight drop-shadow-md">${place.name}</p>
            </div>
          </div>
        `
        slide.onclick = () => {
          this.map.flyTo([place.lat, place.lng], 15)
          this.showDetail(place)
        }
        listContainer.appendChild(slide)
      }
    })

    this.initSwiper()
  }

  private showDetail(place: Place) {
    const sidebar = document.getElementById('sidebar')
    const nameEl = document.getElementById('sidebar-name')
    const descEl = document.getElementById('sidebar-desc')
    const imgEl = document.getElementById('sidebar-img') as HTMLImageElement
    const catEl = document.getElementById('sidebar-category')
    const addressEl = document.getElementById('sidebar-address')
    const taxCodeEl = document.getElementById('sidebar-tax-code')
    const phoneEl = document.getElementById('sidebar-phone')
    const emailEl = document.getElementById('sidebar-email')
    const websiteEl = document.getElementById('sidebar-website')
    const repEl = document.getElementById('sidebar-representative')

    this.currentPlace = place
    if (sidebar && nameEl && descEl && imgEl) {
      nameEl.textContent = place.name
      descEl.textContent = place.industry || 'Thông tin doanh nghiệp'
      imgEl.src = place.img
      if (catEl) {
        catEl.textContent = place.category
        catEl.className = 'inline-block px-3 py-1 bg-orange-100 text-[#F27024] rounded-full text-xs font-bold uppercase tracking-wide self-start shadow-sm border border-orange-200'
      }
      if (addressEl) addressEl.textContent = place.address || 'Đang cập nhật'
      if (taxCodeEl) taxCodeEl.textContent = place.taxCode || 'Đang cập nhật'
      if (phoneEl) phoneEl.textContent = place.phone || 'Đang cập nhật'
      if (emailEl) emailEl.textContent = place.email || 'Đang cập nhật'
      if (websiteEl) websiteEl.textContent = place.website || 'Đang cập nhật'
      if (repEl) repEl.textContent = place.representative || 'Đang cập nhật'

      // Open sidebar using Tailwind translation classes
      sidebar.classList.remove('translate-x-full')
      sidebar.classList.add('translate-x-0')
    }
  }

  private initEventListeners() {
    // Close Sidebar
    document.getElementById('close-sidebar')?.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar')
      if (sidebar) {
        sidebar.classList.remove('translate-x-0')
        sidebar.classList.add('translate-x-full')
      }
    })

    // Close Stats Panel
    document.getElementById('close-stats')?.addEventListener('click', () => {
      const statsPanel = document.getElementById('stats-panel')
      if (statsPanel) {
        statsPanel.classList.add('translate-x-[-120%]')
      }
    })

    // Map Controls - Zoom
    document.getElementById('zoom-in')?.addEventListener('click', () => {
      this.map.zoomIn()
    })
    document.getElementById('zoom-out')?.addEventListener('click', () => {
      this.map.zoomOut()
    })

    // Directions from Sidebar
    document.getElementById('sidebar-directions')?.addEventListener('click', () => {
      if (!this.currentPlace) return
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${this.currentPlace.lat},${this.currentPlace.lng}`, '_blank')
    })

    // Map Click - Create selection marker
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      if (this.selectionMarker) {
        this.map.removeLayer(this.selectionMarker)
      }
      const { lat, lng } = e.latlng

      const markerIcon = L.divIcon({
        className: 'bg-transparent border-none',
        html: `
          <div class="flex flex-col items-center drop-shadow-md">
            <span class="material-symbols-outlined text-rose-500 text-4xl" style="font-variation-settings: 'FILL' 1;">location_on</span>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40]
      })

      this.selectionMarker = L.marker([lat, lng], { icon: markerIcon }).addTo(this.map)

      const popupContent = `
        <div class="flex flex-col items-center p-1 gap-2">
          <span class="text-[11px] font-bold text-slate-700">Vị trí đã chọn</span>
          <button onclick="window.open('https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}', '_blank')" 
            class="flex items-center gap-1 bg-sky-600 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-sky-700 transition">
            <span class="material-symbols-outlined text-[14px]">directions</span>
            Chỉ đường
          </button>
        </div>
      `
      this.selectionMarker.bindPopup(popupContent, {
        className: 'custom-popup popup-glass',
        closeButton: false,
        offset: [0, -30]
      }).openPopup()
    })

    // Map Controls - Locate
    document.getElementById('btn-locate')?.addEventListener('click', () => {
      this.map.locate({ setView: true, maxZoom: 16 })
    })

    // Handle location found — draw red marker + accuracy circle
    this.map.on('locationfound', (e: L.LocationEvent) => {
      // Clear previous location markers
      this.locationLayer.clearLayers()

      const { latlng, accuracy } = e

      // Accuracy circle (blue translucent)
      L.circle(latlng, {
        radius: accuracy,
        color: '#3b82f6',
        weight: 1.5,
        fillColor: '#3b82f6',
        fillOpacity: 0.12,
        interactive: false
      }).addTo(this.locationLayer)

      // Pulsing red dot marker (custom divIcon)
      const pulseIcon = L.divIcon({
        className: '',
        html: `
          <div style="
            position: relative;
            width: 20px; height: 20px;
            display: flex; align-items: center; justify-content: center;
          ">
            <!-- Pulse ring -->
            <div style="
              position: absolute;
              width: 36px; height: 36px;
              border-radius: 50%;
              background: rgba(239,68,68,0.25);
              animation: location-pulse 1.6s ease-out infinite;
              top: 50%; left: 50%;
              transform: translate(-50%, -50%);
            "></div>
            <!-- Red dot -->
            <div style="
              width: 14px; height: 14px;
              border-radius: 50%;
              background: #ef4444;
              border: 2.5px solid white;
              box-shadow: 0 2px 8px rgba(239,68,68,0.6);
              z-index: 1;
            "></div>
          </div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })

      L.marker(latlng, { icon: pulseIcon, zIndexOffset: 1000 })
        .addTo(this.locationLayer)
    })

    this.map.on('locationerror', () => {
      alert('Không thể lấy vị trí của bạn. Vui lòng kiểm tra quyền truy cập vị trí.')
    })

    // Update zoom percent on zoom
    this.map.on('zoomend', () => {
      this.updateZoomPercent()
      this.updateMarkerIcons()
    })

    // Toggle Company List Carousel
    const toggleListBtn = document.getElementById('btn-layers')
    const listContainer = document.querySelector('.flex-1.max-w-4xl.px-8') as HTMLElement
    if (toggleListBtn && listContainer) {
      toggleListBtn.addEventListener('click', () => {
        listContainer.classList.toggle('hidden')
        listContainer.classList.toggle('flex') // ensure it's flex when visible if needed, or just use hidden

        const icon = toggleListBtn.querySelector('.material-symbols-outlined')
        if (icon) {
          const isHidden = listContainer.classList.contains('hidden')
          icon.textContent = isHidden ? 'keyboard_arrow_up' : 'keyboard_arrow_down'
        }
      })
    }
  }

  private updateZoomPercent() {
    const zoom = this.map.getZoom();
    const maxZoom = this.map.getMaxZoom() || 20;
    const percent = Math.round((zoom / maxZoom) * 100);
    const element = document.getElementById('zoom-percent');
    if (element) {
      element.innerText = `${percent}%`;
    }
  }

  private updateMarkerIcons() {
    this.markers.forEach(marker => {
      // @ts-ignore
      const place = marker.options.place as Place
      if (place) {
        marker.setIcon(this.createCustomIcon(place.name, place.countryCode))
      }
    })
  }

  private initClusterGroup() {
    // @ts-ignore
    this.clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 50,
      animate: true,
      animateAddingMarkers: true,
      // @ts-ignore
      animationDuration: 400,
      // Custom Cluster Icon
      iconCreateFunction: (cluster: any) => {
        const count = cluster.getChildCount();
        let size = 40;
        let colorClass = 'from-rose-500 to-rose-600';
        let glowClass = 'bg-rose-400/30';

        if (count > 10) {
          size = 48;
          colorClass = 'from-orange-500 to-rose-600';
          glowClass = 'bg-orange-400/30';
        }
        if (count > 50) {
          size = 56;
          colorClass = 'from-amber-500 to-rose-600';
          glowClass = 'bg-amber-400/30';
        }

        return L.divIcon({
          html: `
            <div class="flex items-center justify-center relative group" style="width: ${size}px; height: ${size}px;">
              <!-- Outer Glow Pulsing -->
              <div class="absolute inset-[-4px] ${glowClass} rounded-full animate-pulse blur-sm"></div>
              
              <!-- Scale-in Animation Wrapper -->
              <div class="w-full h-full rounded-full bg-gradient-to-br ${colorClass} shadow-2xl border-[3px] border-white flex items-center justify-center transform transition-all duration-300 group-hover:scale-110 active:scale-95 z-10"
                   style="animation: clusterIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
                <span class="text-white font-black text-sm drop-shadow-md select-none">${count}</span>
              </div>

              <!-- Animated Ring -->
              <div class="absolute inset-0 border-2 border-white/40 rounded-full animate-ping opacity-20 pointer-events-none"></div>
            </div>
          `,
          className: 'marker-cluster-custom',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2]
        });
      }
    });
  }

  private initTour() {
    // @ts-ignore
    const driverObj = window.driver.js.driver({
      showProgress: true,
      steps: [
        {
          element: '#app-logo',
          popover: {
            title: 'Chào mừng bạn!',
            description: 'Đây là Bản đồ số doanh nghiệp Hà Nam, nơi bạn có thể tra cứu thông tin các doanh nghiệp trong khu vực.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#search-container',
          popover: {
            title: 'Tìm kiếm nhanh',
            description: 'Nhập tên doanh nghiệp hoặc từ khóa để tìm kiếm nhanh trên bản đồ.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#ward-dropdown',
          popover: {
            title: 'Lọc theo khu vực',
            description: 'Chọn Phường/Xã cụ thể để thu hẹp phạm vi tìm kiếm.',
            side: "bottom",
            align: 'start'
          }
        },
        {
          element: '#stats-panel',
          popover: {
            title: 'Bảng thống kê',
            description: 'Khi chọn một khu vực, bảng này sẽ hiển thị tổng số doanh nghiệp và phân loại theo quốc gia.',
            side: "right",
            align: 'start'
          }
        },
        {
          element: '#map',
          popover: {
            title: 'Bản đồ tương tác',
            description: 'Bạn có thể di chuyển, phóng to/thu nhỏ và nhấn vào các biểu tượng doanh nghiệp để xem chi tiết.',
            side: "top",
            align: 'center'
          }
        },
        {
          element: '#help-button',
          popover: {
            title: 'Trợ giúp',
            description: 'Nhấn vào đây bất cứ lúc nào để xem lại hướng dẫn sử dụng trang web.',
            side: "bottom",
            align: 'end'
          }
        }
      ]
    });

    document.getElementById('help-button')?.addEventListener('click', () => {
      driverObj.drive();
    });
    
    // Start tour automatically on first visit
    if (!localStorage.getItem('tour-completed')) {
      setTimeout(() => {
        driverObj.drive();
        localStorage.setItem('tour-completed', 'true');
      }, 2000);
    }
  }
}

// Start Application
window.addEventListener('DOMContentLoaded', () => {
  new MapApp()
})
