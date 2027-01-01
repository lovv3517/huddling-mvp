// 지도에서 길찾기 열기 (S8)
// 지도 앱의 길찾기 화면만 열어요. 출발지·도착지는 사용자가 직접 적어요.
// 길찾기 API도, 주소를 좌표로 바꾸는 API도 부르지 않아요. (decisions 14번)

// 로고는 사용자가 준 480px 이미지(2027-01-01)예요. 화면에서 바탕 모서리만 둥글게 하고, 색과 비율은 바꾸지 않아요.
export const MAP_LINKS = [
  {
    name: "네이버 지도",
    logo: "/maps/naver-map.webp",
    // 네이버 지도 길찾기 화면(대중교통). 휴대폰에서는 네이버 지도 앱이나 모바일 웹으로 넘어가요.
    url: "https://map.naver.com/p/directions/-/-/-/transit",
  },
  {
    name: "카카오 지도",
    logo: "/maps/kakao-map.webp",
    // 카카오맵 길찾기 화면. 휴대폰에서는 카카오맵 앱의 대중교통 길찾기로 넘어가요.
    url: "https://map.kakao.com/?target=traffic",
  },
] as const;
