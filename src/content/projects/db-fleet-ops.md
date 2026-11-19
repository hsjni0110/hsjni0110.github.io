---
title: "DB FleetOps"
description: "여러 MySQL의 백업을 복원해 검증하고, 쓰기 요청을 막는 세션을 찾는 운영 도구"
lead: "MySQL 쓰기 지연 진단과 백업 복원 검증"
kind: "personal"
period: "2026년"
role: "MySQL 진단·복구 실험 설계, Spring Boot API·Go Agent·Vue 콘솔 개발"
status: "completed"
order: 1
featured: true
summary:
  problem: "응답 시간만으로는 차단 세션을 알기 어렵고, 백업 파일만으로는 주문 데이터의 복원 여부를 알기 어려움"
  decision: "InnoDB 잠금 관계 조회, 임시 DB 복원과 필수 테이블 검증, 바이너리 로그 재생"
  outcome: "같은 행 갱신 48건을 모두 커밋하면서 로컬 실험의 쓰기 p95를 778.48ms에서 220.86ms로 단축"
hero:
  src: "../../assets/projects/db-fleet-ops/lock-wait.jpg"
  alt: "DB FleetOps 콘솔에서 대기 세션 2267과 잠금 보유 세션 2266을 표시한 화면"
  caption: "MySQL 콘솔에서 2267번의 갱신을 막은 세션 2266을 식별"
sources:
  - label: "GitHub 저장소"
    url: "https://github.com/hsjni0110/db-fleet-ops"
  - label: "최근 구현과 검증 증적 커밋"
    url: "https://github.com/hsjni0110/db-fleet-ops/commit/b93c9fe836bb39b156accfb3b8fb4f9f9b9e592a"
  - label: "잠금 진단과 실측 기록"
    url: "https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/9-DB-FleetOps-배포와-관측성.md#12-mysql-행-잠금-장애-진단"
  - label: "복원 검증과 시점 복구 기록"
    url: "https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/8-백업-복원-검증-구조.md"
---

2026년 개인 프로젝트로, 여러 MySQL 서버를 관리하는 운영자가 **어떤 연결이 쓰기를 막는지 찾고, 백업으로 업무에 필요한 데이터를 되살릴 수 있는지 확인하는 도구**를 만들었습니다. 진단 API와 운영 콘솔, 백업을 실행하는 Go Agent를 구현하고, 테스트용 MySQL에서 잠금 대기와 잘못된 데이터 삭제를 재현했습니다.

## 잠금 범위를 줄여 쓰기 p95를 약 72% 단축

로컬 MySQL 실험에서 지연이 발생하는 위치를 잠금 획득 앞으로 옮겼습니다. 쓰기 p95는 **778.48ms에서 220.86ms**로 줄었고, 두 조건 모두 갱신 48건을 완료했습니다.

직원 두 명이 같은 상품의 재고를 수정하는 상황을 가정했습니다. 첫 번째 요청은 재고를 바꿨지만 변경을 확정하는 `COMMIT`을 아직 보내지 않았습니다. 그동안 MySQL은 해당 행에 잠금을 걸어 두므로 두 번째 요청은 기다립니다. 느린 요청만 보면 두 번째 요청을 고치기 쉽지만, 먼저 확인할 곳은 첫 번째 요청이 변경을 확정하기까지 무슨 일을 하는지입니다.

### 콘솔에서 쓰기를 막은 연결을 식별

대표 화면에서 대기 중인 2267번 연결을 2266번이 막고 있음을 확인했습니다. 2266번의 변경을 롤백하자 2267번이 갱신을 마쳤고, 콘솔의 대기 목록도 비었습니다. [잠금 해제 후 화면][lock-released] · [MySQL 통합 테스트][lock-test]

MySQL의 `performance_schema.data_lock_waits`에는 어느 연결이 어느 연결을 기다리는지 기록됩니다. 이를 `threads`와 연결해 운영자가 콘솔의 세션 번호로 바로 찾아갈 수 있게 했습니다. 잠금을 잡은 연결은 SQL 실행을 끝내고 기다리는 중일 수 있으므로, 화면에 표시할 쿼리가 비어 있어도 세션 번호는 남겼습니다. [잠금 조회 SQL][lock-adapter] · [콘솔 구현][lock-console]

### 같은 180ms를 넣어 잠금 보유 시간의 영향을 비교

예를 들어 재고를 바꾸기 전에 외부 서비스에서 요청 정보를 받아야 한다면, 응답을 먼저 받은 뒤 재고 행을 잠글 수 있습니다. 잠금을 잡고 기다리면 다음 요청도 그 시간만큼 밀립니다. 잠금을 잡기 전에 기다리면 여러 요청이 동시에 응답을 받을 수 있습니다.

이 차이를 확인하려고 로컬 MySQL에서 세션 4개로 같은 행을 갱신했습니다. 두 조건에 똑같이 180ms를 넣고 기다리는 위치만 바꿨습니다. p95는 요청 100건 중 95건이 어느 시간 안에 커밋을 마쳤는지 보여 주는 지표입니다. [부하 실험 코드][lock-load] · [실험 결과 화면][lock-measurements]

| 실험 조건 | 쓰기 p95 | 커밋 완료 |
| --- | ---: | ---: |
| 잠금 획득 후 180ms 지연 | 778.48ms | 48 / 48 |
| 잠금 획득 전 180ms 지연 | 220.86ms | 48 / 48 |

## 주문과 상품 내역을 복원해 조회 가능 여부 확인

주문 백업 작업 #15를 별도 MySQL 스키마에 복원해 **주문과 주문 상품 내역을 모두 읽을 수 있음**을 확인했습니다. 결과는 운영 콘솔과 API에서 각각 조회할 수 있습니다. [복원 검증 화면][restore-image] · [검증 기록][restore-doc]

주문 번호는 복원됐는데 무엇을 주문했는지 조회할 수 없다면, 배송 담당자는 출고를 재개하기 어렵습니다. 이 상황을 미리 확인하기 위해 백업 검증을 요청하면 덤프 파일을 만든 Agent가 별도 MySQL 스키마에 같은 파일을 복원하도록 했습니다. 파일이 Agent의 로컬 경로에 있기 때문입니다. 복원본에서는 필수 테이블을 찾고 행 수까지 조회합니다. 덤프 생성과 복원 검증을 별도 Task로 기록해 어느 단계에서 멈췄는지도 볼 수 있게 했습니다. [백업 워크플로][workflow] · [테이블 검증 코드][restore-verifier]

### 같은 크기로 내용이 바뀐 백업을 복원 전에 차단

파일의 숫자 하나를 바꿔 복원을 요청했을 때, 백업 당시 기록한 SHA-256과 값이 달라져 **MySQL 명령을 실행하기 전에 중단**했습니다. [손상 재현 테스트][checksum-test] · [테스트 결과 화면][checksum-image]

백업 파일에 적힌 주문 금액이 `10000`에서 `90000`으로 바뀌었다고 가정해 봅시다. 숫자의 자릿수도, 주문 건수도 같습니다. MySQL 입장에서는 두 값 모두 유효해서 그대로 복원합니다. 파일 크기와 복원 후 행 수만 보면 잘못된 금액을 알아차리기 어렵습니다.

그래서 덤프를 만들 때 파일 전체의 SHA-256을 저장하고 복원 직전에 다시 계산했습니다. 두 값이 다르면 임시 스키마를 만들기 전에 `BACKUP_INTEGRITY_CHECK_FAILED`를 반환합니다. 같으면 검증에 사용한 파일을 그대로 MySQL에 전달합니다. [복원 실행 코드][restore-runner]

## 잘못된 주문 삭제 직전까지 복구

백업 이후에 받은 정상 주문까지 되살리기 위해, 별도 MySQL에 백업을 복원하고 **잘못된 삭제 직전까지만 변경 기록을 적용**하는 절차를 실습했습니다.

예를 들어 가게에 1번 주문만 있을 때 백업을 만들었다고 가정했습니다. 그 뒤 2번과 3번 주문이 들어왔고, 직원이 실수로 3번을 지웠습니다. 4번 주문은 그 뒤에 들어왔습니다. 삭제 직전으로 돌아가려면 그때 가게가 받은 **1·2·3번 주문**이 남아야 합니다.

![1번 주문을 백업한 뒤 2·3번을 정상 등록합니다. 복원본은 등록 기록까지만 적용해 1·2·3번을 되살립니다. 그다음의 3번 삭제와 4번 등록은 복구 목표 시점보다 뒤입니다.](../../assets/projects/db-fleet-ops/recovery-timeline.svg)

백업을 열면 1번만 있습니다. 그 뒤의 주문을 살리려면 MySQL이 변경을 순서대로 적어 둔 **바이너리 로그**에서 2번과 3번의 등록을 가져와야 합니다. 여기서 시작과 끝을 각각 정해야 합니다.

- **어디서 시작할까?** 1번 등록부터 다시 적용하면 이미 있는 주문을 또 넣게 됩니다. 2번 등록보다 늦게 시작하면 정상 주문을 놓칩니다. 그래서 `mysqldump`가 백업에 적어 둔 로그 파일명과 정확한 위치부터 재생했습니다.
- **어디서 멈출까?** 3번 등록보다 일찍 멈추면 되살릴 주문이 없습니다. 삭제 기록까지 적용하면 방금 복원한 3번이 다시 사라집니다. 그래서 삭제 트랜잭션이 시작되기 직전 위치를 `mysqlbinlog --stop-position`에 지정했습니다. 적용 전에 로그 파일과 해시, 시작과 끝이 실제 기록의 경계인지도 확인했습니다. [시점 복구 스크립트][pitr-script]

이 예를 테스트 데이터로 옮겨 별도 MySQL에서 실습했습니다. 스크립트는 백업만 열었을 때 1번, 로그까지 적용했을 때 1·2·3번의 ID와 값이 돌아오고 4번은 없는지 검사합니다. 로컬 실행은 완료했고 실행 출력과 복구 시간은 기록하지 않았습니다. 기존 백업에 시작 위치가 없으면 콘솔에 `미기록`으로 표시되는 것을 확인했습니다. 새 백업의 콘솔 위치와 덤프에 적힌 값을 대조하는 검증은 남아 있습니다. [로그 위치 기록 코드][dump-runner] · [기존 백업 화면][pitr-image]

## 백업 중 Go Agent의 최대 생존 신호 간격을 2초로 줄임

Go Agent에서 생존 신호를 별도 goroutine으로 보냈습니다. 백업 명령에 20초 지연을 준 재현 실험에서 최대 신호 간격이 **21초에서 2초**로 줄었고, 백업도 완료됐습니다. [Agent 실행 코드][agent-loop] · [20초 지연 실험][heartbeat-test]

중앙 서버에 백업을 요청하면, MySQL에 접근할 수 있는 곳의 Agent가 작업을 가져가 `mysqldump`를 실행합니다. 중앙 서버는 작업 기록과 순서를 관리합니다. 백업을 기다리는 프로그램을 분리하면 운영자는 백업 중에도 같은 API에서 상태를 조회할 수 있습니다. [중앙 서버와 Go Agent 설계][agent-adr]

백업 실행과 신호 전송이 같은 흐름에 있으면 백업이 끝날 때까지 신호를 보낼 수 없습니다. 중앙 서버에서 보면 바쁜 Agent와 종료된 Agent가 모두 조용합니다. 신호 전송을 별도 goroutine에 두어 백업 명령이 끝나기를 기다리는 동안에도 응답할 수 있게 했습니다.

Agent가 살아 있어도 특정 작업을 계속할 권한인 **Lease**는 끝날 수 있습니다. 예를 들어 네트워크가 끊겨 첫 번째 시도가 Lease를 갱신하지 못하면 서버는 두 번째 시도를 시작할 수 있습니다. 첫 번째 덤프 명령까지 살아 있으면 같은 백업을 두 번 실행하게 됩니다. Go에서는 작업의 취소 신호인 `context`를 `exec.CommandContext`에 전달했습니다. Lease를 잃으면 실행 중인 명령을 멈추고 이전 시도의 완료 보고를 건너뜁니다. 주기적으로 신호를 보내면서 작업을 실행하고, 필요할 때 실제 OS 명령까지 취소할 수 있다는 점이 Go를 고른 이유입니다. [실행권 취소 코드][agent-lease] · [덤프 명령 코드][dump-runner]

## 완료 응답이 사라져도 복원 작업은 한 번만 시작

백업 완료 응답을 일부러 끊은 뒤 Agent의 완료 보고를 다시 보냈습니다. 서버는 기존 결과를 HTTP 200으로 돌려줬고, **복원 검증 Task는 한 개만** 생성됐습니다. [응답 유실 테스트][report-test]

Agent가 백업을 끝내고 “완료”를 보냈는데 답이 오지 않는 상황을 재현했습니다. 요청이 서버에 도착하지 않았다면 같은 완료 보고를 다시 보내야 복원이 시작됩니다. 서버가 이미 완료를 기록하고 답만 사라졌다면, 다시 온 보고를 새 요청처럼 처리할 경우 복원이 한 번 더 시작될 수 있습니다.

그래서 서버가 실행 시도 번호, 보고 ID, 성공·실패 유형, 내용 해시를 비교하도록 했습니다. 네 가지가 모두 같으면 앞서 처리한 보고이므로 이미 저장한 결과를 돌려줍니다. 종료된 작업에 다른 보고가 오면 HTTP 409로 응답합니다. [결과 접수 코드][report-service]

### 검증 범위

성능 수치는 로컬 MySQL에서 같은 행을 갱신한 실험 결과입니다. 복원 검증은 샘플 데이터로 수행했습니다. 운영 트래픽, 대용량 복원, 원본과 복원본의 행별 일치, 여러 로그 파일을 잇는 시점 복구는 추가 검증 범위입니다.

[lock-adapter]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/main/java/com/dbfleetops/health/infra/MySqlDiagnosticAdapter.java#L309-L332
[lock-console]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/db-fleetops-console/src/pages/DatabaseDetailPage.vue
[lock-test]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/test/java/com/dbfleetops/health/infra/MySqlLockWaitIntegrationTest.java#L37
[lock-load]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/test/java/com/dbfleetops/health/infra/MySqlLockWaitIntegrationTest.java#L145
[lock-released]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/9-mysql-lock-released.jpg
[lock-measurements]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/9-mysql-lock-measurements.jpg
[workflow]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/main/java/com/dbfleetops/operation/workflow/backup/BackupWorkflow.java#L167-L204
[agent-adr]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/docs/4-중앙-관제-서버와-Go-Agent-분리-구조.md#5-현장-실행기의-go-선택
[agent-loop]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/agent-go/internal/application/agent_service.go#L334-L384
[agent-lease]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/agent-go/internal/application/agent_service.go#L194-L228
[heartbeat-test]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/failureTest/java/com/dbfleetops/failure/scenario/AgentFailureTest.java#L65-L87
[report-service]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/main/java/com/dbfleetops/operation/task/application/service/TaskReportService.java#L47-L113
[report-test]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/failureTest/java/com/dbfleetops/failure/scenario/AgentFailureTest.java#L139-L166
[restore-doc]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/8-백업-복원-검증-구조.md
[restore-verifier]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_verifier.go
[restore-runner]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_runner.go#L101-L222
[restore-image]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/7-restore-verify.jpg
[checksum-test]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_runner_test.go
[checksum-image]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/8-restore-checksum-test.jpg
[pitr-script]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/scripts/mysql-pitr-rehearsal.py#L54-L81
[dump-runner]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/backup/mysql_dump_runner.go#L118-L186
[pitr-image]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/8-pitr-legacy-backup.jpg
