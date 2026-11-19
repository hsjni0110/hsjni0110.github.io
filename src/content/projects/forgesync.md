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

ForgeSync는 CNC 설비가 가장 오래 멈춘 구간을 찾아 원본 기록까지 확인하는 도구입니다. NIST가 공개한 설비 한 대의 기록 약 13시간 47분을 사용했습니다.

## 기록이 끊긴 시간을 정지 시간에서 분리

이전 화면의 정지 시간은 6시간 33분이었습니다. 이 숫자만 보면 설비가 그 시간 내내 멈춘 것처럼 보입니다. 기록이 없는 시간을 따로 분류하자 **멈춤 3시간 2분과 기록 없음 3시간 30분**을 구분해서 보여 줄 수 있었습니다.

정지를 조사할 때는 어느 구간을 볼지부터 정해야 합니다. 화면 첫 줄에 가장 길게 멈춘 구간을 표시하고, 버튼을 누르면 그 구간의 운전 모드와 경고, 측정값을 같은 시간축에서 볼 수 있게 했습니다. 경고와 정지가 같은 시점에 발생해도 경고를 정지 원인으로 단정하지 않았습니다.

![선택한 정지 구간에서 운전 상태와 측정 기록을 확인하는 화면](../../assets/projects/forgesync/detail.webp)

[상세 화면 크게 보기](../../images/forgesync-detail.webp) · [3D 화면 크게 보기](../../images/forgesync-factory.webp)

## 가공 시간으로 조사할 구간을 고름

초기 판정에서는 센서 편차 중 가장 큰 값이 결과를 좌우했습니다. 평소 움직임이 거의 없는 센서는 조금만 바뀌어도 상대적으로 큰 편차가 나왔습니다. 약 122개 가공 구간에서 가공 시간 차이를 우선 보여 주고, 센서값은 해당 구간을 조사할 때 참고하도록 바꿨습니다. [판정 코드](https://github.com/hsjni0110/forge-sync/blob/main/apps/factory-api/src/main/java/com/forgesync/factoryapi/processanalytics/domain/AnomalyAssessmentPolicy.java)

## 같은 기록을 다시 받아도 한 번만 반영

약 11만 6천 건의 관측 기록을 공통 형식으로 바꾸고, MQTT QoS 1로 전송했습니다. 재전송된 기록은 Spring Boot의 Inbox에서 DB 고유 제약과 트랜잭션으로 걸러냈습니다. 발생 시각과 수신 순서를 구분해 늦게 도착한 과거 값이 최신 상태를 덮지 않도록 했고, 상태를 REST와 WebSocket으로 React 화면에 전달했습니다.

<h2 id="ai-workflow">코딩 에이전트와 작업 기준을 공유하는 방법</h2>

에이전트가 시간 필드나 중복 처리 규칙을 작업마다 다르게 해석하면 화면 집계도 달라집니다. [AGENTS.md](https://github.com/hsjni0110/forge-sync/blob/main/AGENTS.md)에 원본 보존과 시간 필드 규칙을 적고, 사용자 동작 단위로 테스트를 먼저 작성했습니다. 작업은 RED–GREEN–REFACTOR 순서로 진행했습니다.

[통합 검증 명령](https://github.com/hsjni0110/forge-sync/blob/main/scripts/verify)은 Python·Java·웹 검사와 빌드를 묶습니다. Docker가 필요한 통합 검사와 실행 여부는 [검증 장부](https://github.com/hsjni0110/forge-sync/blob/main/docs/verification-ledger.md)에 기록했습니다.

## 검증 범위

설비 한 대의 공개 기록으로 구간 분류와 원본 조회를 확인했습니다. 실제 정상·불량을 구분한 정답 데이터가 없어 판정 정확도는 측정하지 못했습니다.
