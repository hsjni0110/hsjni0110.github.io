export const profile = {
  name: '한석진',
  email: 'seokjin.han010@gmail.com',
  githubUrl: 'https://github.com/hsjni0110',
  velogUrl: 'https://velog.io/@hsjni0110/posts',
  experience: [
    { company: '모플', period: '2025.09 — 2026.03', role: '백엔드 · 데이터 파이프라인', bullets: ["Citus Coordinator 부하 집중 원인을 SQL 실행 계획과 데이터 이동 경로로 분석", "분산 키·조인 조건·co-location 검토 및 Worker 간 데이터 이동 축소", "dbt Custom Incremental로 분산 대상 테이블에 직접 적재해 배치 처리 시간 단축", "적재 전후 건수와 재고 수량 비음수 조건을 대조해 정합성 검증"], stack: 'PostgreSQL · Citus · dbt · SQL' },
    { company: '스마트뉴비', period: '2024.07 — 2024.12', role: '백엔드 개발', bullets: ["인턴메이트의 대외활동·채용 공고 CRUD, 사용자 정보 기반 추천, 인증·파일 처리 API 개발", "Spring Boot·MySQL 서비스 AWS 배포 및 Redis·S3 활용 기능 구현", "MapStruct로 DTO 변환 코드 정리, FixtureMonkey로 테스트 데이터 구성 간소화", "주요 API 인수 테스트 작성 및 코드 리뷰 참여"], stack: 'Java · Spring Boot · MySQL · Redis · AWS S3' },
  ],
  education: [
    { title: '충남대학교 컴퓨터융합학부', detail: '학사 · 2020.03 — 2026.02', bullets: ["동아리 백엔드 교육 및 팀 프로젝트 참여", "스타트업 서비스 개발·데이터 처리 실무 경험"] },
    { title: '현대자동차 HINT 제조지능화 과정', detail: '2026.07 — 2026.10', bullets: ["제조 공정·설비 데이터 학습 및 생산 현장 견학", "공개 CNC 기록의 작업·멈춤·기록 누락을 구분하는 ForgeSync 개발"] },
    { title: 'UC San Diego Qualcomm Institute', url: 'https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12318857', linkLabel: '금융 감성 분석을 위한 BERT 모델 결합 준지도 학습 접근법', detail: 'AI 연구 교육 프로그램 · 2025.01 — 2025.02', bullets: ["비라벨 금융 뉴스를 활용한 BERT 준지도학습 연구", "Self-training·의사 라벨링 적용 및 학습 조건 조정", "5-Fold 교차검증과 문장 임베딩 기반 유사도 분석, 학술 논문 게재"] },
  ],
  activities: [
    { title: '멋쟁이사자처럼 대학생', detail: '2024년 교육생 · 2025년 백엔드 운영진', bullets: ["2024년 교육생: 백엔드 학습과 팀 프로젝트 참여, 프로젝트 요구사항·사용 맥락 검토", "2025년 운영진: 교육생 과제·코드 리뷰, 로그와 코드로 오류 원인을 찾도록 피드백", "반복 오류의 재현 방법·확인 항목을 Wiki로 정리해 운영진과 공유"] },
  ],
} as const;
