---
title: "ForgeSync"
description: "설비의 작업·멈춤·기록 누락을 구분하고, 선택 구간의 원본 기록을 확인하는 디지털 트윈"
lead: "설비가 언제, 얼마나 멈췄는지\n먼저 보여주는 화면"
kind: "personal"
period: "2026년"
role: "기획 · 데이터 설계 · 백엔드 · 프런트엔드 · 검증"
status: "completed"
order: 3
featured: true
hero: {"src": "../../assets/projects/forgesync/overview.webp", "alt": "작업·멈춤·기록 없음을 구분한 ForgeSync 대시보드", "caption": "작업·멈춤·기록 없음의 분리 표시"}
summary: {"problem": "기록 누락의 정지 집계와 센서 편차의 과도한 해석 가능성", "decision": "정지·기록 누락 분리와 가공 시간 중심 판정, 선택 구간의 상태·원본 조회", "outcome": "공개 CNC 설비 1대의 하루 기록으로 구현, 실제 불량 판별 정확도와 현장 사용성 미검증"}
sources: [{"label": "저장소", "url": "https://github.com/hsjni0110/forge-sync"}, {"label": "분석 판정 정책", "url": "https://github.com/hsjni0110/forge-sync/blob/main/apps/factory-api/src/main/java/com/forgesync/factoryapi/processanalytics/domain/AnomalyAssessmentPolicy.java"}]
---

## 공개 CNC 기록으로 정지 구간을 조사하는 도구

- 설비가 멈추거나 가공 시간이 달라진 구간을 찾고 당시 상태·원본 기록을 조회하는 도구 구현
- 제조지능화 과정과 자료 조사를 바탕으로 조사 흐름을 가정한 개인 프로젝트
- NIST 공개 CNC 설비 1대의 약 13시간 47분 관측 기록 사용

## 설비 기록 재생과 최신 상태 구성

- RPM·이송 속도·부하·축 위치 등 약 11만 6천 건의 CNC 관측 기록을 공통 형식으로 정규화
- Python 재생·게이트웨이 → MQTT QoS 1 → Spring Boot Inbox → 상태 스냅샷 → REST·WebSocket → React 2D·3D 화면 연결
- DB 고유 제약과 트랜잭션으로 중복 반영 방지, 발생 시각·재생 시각·수신 순서를 구분해 과거 값의 최신 상태 덮어쓰기 방지
- 결측과 실제 0, 최신 값과 오래된 값 구분 및 좌표 근거가 없는 회전축의 표시 제한

## 기록 누락과 설비 정지의 분리

- 기록이 끊긴 시간은 정지 시간에서 제외하고 별도 표시
- 알람과 정지가 같은 시점에 기록돼도 인과관계의 근거 없이 알람을 정지 원인으로 분류하지 않음
- 품질 원천 데이터가 없는 항목은 불량률·종합 효율 산출에서 제외

## 센서 최대 편차 대신 가공 시간 중심 판정

- 초기 방식의 문제: 평소 변동 폭이 작은 센서의 미세한 편차가 높은 점수를 만들고, 최대 편차 하나가 전체 판정을 좌우
- 약 122개 가공 구간에서 가공 시간 차이를 대표 기준으로 조정하고, 센서값과 원본 기록을 참고 근거로 제공

## 가장 긴 멈춤 구간을 첫 문장과 바로가기 버튼으로 안내

- 첫 문장에서 가장 오래 멈춘 시간 안내, 바로가기 버튼으로 해당 구간 이동
- 선택한 구간의 운전 모드·경고·측정 기록을 같은 시간축에서 조회

![선택한 정지 구간을 확대해 같은 시점의 사실을 보여주는 화면](../../assets/projects/forgesync/detail.webp)

- 선택 구간의 상태와 측정 기록 확인 · [화면 크게 보기](../../images/forgesync-detail.webp)

![해당 시점의 측정값과 3D 설비 모형을 함께 보여주는 공장 보기](../../assets/projects/forgesync/factory.webp)

- 공개 데이터에서 가져온 측정 기록과 시각화용으로 구성한 3D 배치·설비 모형의 출처 구분 · [화면 크게 보기](../../images/forgesync-factory.webp)

<h2 id="ai-workflow">AI 코딩 에이전트의 작업 기준과 검증 절차</h2>

- [AGENTS.md](https://github.com/hsjni0110/forge-sync/blob/main/AGENTS.md)에 제품 요구사항, 설계 결정 기록, 도메인 용어·데이터 계약, 작업 단계와 테스트의 우선순위 명시
- 기술 계층별 분할 대신 사용자 동작과 인수 조건으로 작업을 나누고 RED–GREEN–REFACTOR 적용
- 원본 보존·출처 추적·시간 필드 구분·중복 수신 처리 규칙을 명시하고, 문서와 코드의 충돌은 설계 결정 후보와 검증 장부에 기록
- [통합 검증 명령](https://github.com/hsjni0110/forge-sync/blob/main/scripts/verify)으로 Python·Java·웹 검사와 빌드 연결
- Docker가 필요한 MQTT 수신·DB 트랜잭션·동시 Inbox·브라우저 흐름은 별도 검사로 분리하고 미실행 항목을 [검증 장부](https://github.com/hsjni0110/forge-sync/blob/main/docs/verification-ledger.md)에서 구분
- 관련 글: [Context Engineering 활용 방안](https://velog.io/@hsjni0110/나의-Context-Engineering-활용-방안)

## 판정 규칙과 기록 전달 검증

- 가공 시간과 센서값의 역할을 구분하는 판정 코드·테스트 작성
- 기록 전달 과정의 중복과 순서 뒤바뀜을 다루는 설계·평가 기록 작성
- 실제 정상·불량 정답이 없어 탐지 정확도 개선은 미검증

## 설비 1대·하루 기록의 검증 한계

- 여러 설비·기간에 대한 판정 기준의 일반화와 현장 엔지니어 대상 사용성 미검증
- 가공 시간 변화만으로 고장·불량 판별 불가
- 추가 검증: 현장 작업 기록과 분석 구간 대조, 엔지니어의 구간 탐색·기록 확인 과정 관찰
