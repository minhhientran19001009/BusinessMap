import type { Place, AdminUnit } from '../types';

export const PLACES: Place[] = [
    {
        id: 1,
        name: 'Tập đoàn Vingroup',
        lat: 20.5409855,
        lng: 105.9169299,
        desc: 'Tập đoàn đa ngành hàng đầu Việt Nam, hoạt động trong các lĩnh vực bất động sản, công nghệ, công nghiệp.',
        img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'Số 7 Đường Bằng Lăng 1, Vinhomes Riverside, Long Biên, Hà Nội',
        phone: '024 3974 9999',
        hours: '08:00 - 17:30',
        countryCode: 'vn'
    },
    {
        id: 2,
        name: 'Samsung Electronics Việt Nam',
        lat: 20.534338,
        lng: 105.9106837,
        desc: 'Nhà sản xuất thiết bị điện tử hàng đầu thế giới từ Hàn Quốc, có các nhà máy lớn tại Việt Nam.',
        img: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'KCN Yên Phong, Bắc Ninh',
        phone: '0222 3696 111',
        hours: 'Mở cửa cả ngày',
        countryCode: 'kr'
    },
    {
        id: 3,
        name: 'Honda Việt Nam',
        lat: 20.5308533,
        lng: 105.9288641,
        desc: 'Công ty liên doanh giữa Honda Motor Nhật Bản và các đối tác Việt Nam, chuyên sản xuất xe máy và ô tô.',
        img: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'Phúc Thắng, Phúc Yên, Vĩnh Phúc',
        phone: '1800 8001',
        hours: '07:30 - 16:30',
        countryCode: 'jp'
    },
    {
        id: 4,
        name: 'Microsoft Việt Nam',
        lat: 20.545,
        lng: 105.925,
        desc: 'Văn phòng đại diện của tập đoàn công nghệ đa quốc gia Hoa Kỳ tại Việt Nam.',
        img: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'Tòa nhà Capital Tower, 109 Trần Hưng Đạo, Hà Nội',
        phone: '024 3926 3000',
        hours: '09:00 - 18:00',
        countryCode: 'us'
    },
    {
        id: 5,
        name: 'Shopee Việt Nam',
        lat: 20.538,
        lng: 105.935,
        desc: 'Nền tảng thương mại điện tử hàng đầu khu vực Đông Nam Á, thuộc tập đoàn Sea Group Singapore.',
        img: 'https://images.unsplash.com/photo-1557821552-17105176677c?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'Tòa nhà Saigon Centre, Quận 1, TP. HCM',
        phone: '1900 1221',
        hours: 'Mở cửa cả ngày',
        countryCode: 'sg'
    },
    {
        id: 6,
        name: 'Viettel Group',
        lat: 20.542,
        lng: 105.912,
        desc: 'Tập đoàn Công nghiệp - Viễn thông Quân đội, doanh nghiệp viễn thông lớn nhất Việt Nam.',
        img: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=800',
        category: 'Công ty',
        address: 'Số 1 Trần Hữu Dực, Mỹ Đình, Hà Nội',
        phone: '1800 8098',
        hours: '08:00 - 18:00',
        countryCode: 'vn'
    }
];

export const adminUnits: AdminUnit[] = [];
