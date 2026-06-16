export interface Place {
    id: number;
    name: string;
    lat: number;
    lng: number;
    desc: string;
    img: string;
    category: string;
    address?: string;
    phone?: string;
    taxCode?: string;
    email?: string;
    website?: string;
    representative?: string;
    industry?: string;
    adminUnitId?: number;
    countryCode?: string; // e.g. 'vn', 'jp', 'kr', 'us'
    hours?: string;
}

export interface AdminUnit {
    id: number;
    name: string;
    type: string;
    lat: number;
    lng: number;
}
