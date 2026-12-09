/**
 * 🎨 앱 전체 색상·간격
 *
 * 화면 코드에서 색상 코드('#FF6B35')를 직접 쓰지 말고 여기 있는 이름을 써 주세요.
 * 나중에 디자인이 바뀌면 이 파일만 고치면 됩니다.
 */

export const colors = {
  /** 메인 색 (달리기 = 주황) */
  primary: '#FF6B35',
  /** 보조 색 (버스 = 파랑) */
  bus: '#1E88E5',
  /** 성공 (포인트, 탑승) */
  success: '#2E7D32',
  /** 위험 (삭제 등) */
  danger: '#D32F2F',

  background: '#F6F7F9',
  card: '#FFFFFF',
  border: '#E3E6EA',

  text: '#1B1F24',
  textSecondary: '#5F6B7A',
  textOnPrimary: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
} as const;

export const radius = {
  card: 16,
  button: 12,
} as const;
