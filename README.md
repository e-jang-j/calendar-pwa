# Calendar PWA

React + TypeScript + Vite로 만든 월간 캘린더 앱입니다.

현재는 월간 달력 화면, 날짜 선택, 일정 추가/수정/삭제, 로컬 저장, 일본/한국 공휴일 표시까지 구현되어 있습니다.  
목표는 iPhone/iPad에서 홈 화면에 추가해 앱처럼 사용할 수 있는 PWA 캘린더로 발전시키는 것입니다.

## 프로젝트 소개

이 프로젝트는 모바일에서도 보기 쉬운 월간 캘린더를 만드는 앱입니다.

- React + TypeScript + Vite 기반
- 일정은 브라우저 `localStorage`에 저장
- iPhone/iPad Safari 홈 화면 추가를 고려한 PWA 설정 포함

## 현재 구현된 기능

- 월간 달력 UI
- 이전 달 / 오늘 / 다음 달 이동
- 연도 / 월 선택
- 날짜 선택
- 마우스 휠 및 모바일 스와이프로 월 이동
- 사용자 일정 추가 / 수정 / 삭제
- 제목, 시간, 메모 입력
- 입력 검증
- 일본 / 한국 공휴일 표시
- PWA manifest, service worker, 홈 화면 아이콘 연결
- 첫 접속 후 오프라인에서 기본 앱 셸 열기

## 실행 방법

```bash
npm install
npm run dev
```

개발 서버가 실행되면 브라우저에서 표시된 주소로 접속하면 됩니다.  
보통은 `http://localhost:5173/` 입니다.

휴대폰에서 같은 Wi-Fi로 확인하려면:

```bash
npm run dev -- --host
```

이후 터미널에 표시되는 `http://192.168.x.x:5173/` 같은 주소를 iPhone/iPad Safari에서 열면 됩니다.

## 빌드 방법

```bash
npm run build
```

빌드 결과물은 `dist` 폴더에 생성됩니다.

## 폴더 구조

```text
public/
  manifest.webmanifest    PWA 앱 정보
  sw.js                   service worker
  icons/                  홈 화면 아이콘

src/
  App.tsx                 메인 조립 및 상태 연결
  App.css                 캘린더/폼 스타일
  index.css               전역 스타일
  main.tsx                앱 시작 파일
  registerSW.ts           service worker 등록
  components/             UI 컴포넌트
  lib/                    날짜/공휴일/저장/검증 로직
  types/                  타입 정의
```

## 앞으로 추가 예정 기능

- 반복 일정
- 일정 검색 / 필터
- 일정 백업 / 동기화
- PWA 설치 후 UX 개선
- 오프라인 지원 범위 확장

## iPhone/iPad PWA 목표

최종 목표는 Safari에서 앱을 열고 홈 화면에 추가한 뒤, 일반 앱처럼 실행하는 것입니다.

- 홈 화면 아이콘 표시
- 브라우저 탭이 아닌 독립 화면처럼 실행
- 기본 앱 셸 오프라인 대응
- 모바일 터치 중심 UI 유지

## iPhone/iPad에서 홈 화면에 추가하는 방법

1. Safari에서 앱을 엽니다.
2. 하단 공유 버튼을 누릅니다.
3. `홈 화면에 추가`를 선택합니다.
4. 이름을 확인한 뒤 `추가`를 누릅니다.
5. 홈 화면에 생성된 아이콘을 눌러 앱처럼 실행합니다.

참고:

- iPhone/iPad에서는 Safari로 여는 것이 가장 안정적입니다.
- 홈 화면 아이콘과 service worker가 제대로 적용되려면 한 번은 온라인 상태로 앱을 열어야 합니다.
- PWA 동작 확인은 `npm run build` 후 실제 배포 환경에서 테스트하는 것이 가장 정확합니다.
