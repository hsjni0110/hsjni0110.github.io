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
  alt: "잠금 대기 세션과 잠금을 가진 세션을 보여 주는 DB FleetOps 콘솔"
  caption: ""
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

MySQL 운영자가 쓰기를 막는 연결을 찾고 백업의 복원 가능 여부를 확인할 수 있도록 DB FleetOps를 만들었습니다. 로컬 MySQL에서 행 잠금과 잘못된 삭제를 재현하고, 백업 결과를 운영 콘솔로 전달하는 과정도 테스트했습니다.

## 잠금을 잡기 전에 기다리자 쓰기 p95가 약 72% 줄었습니다

두 요청이 같은 행을 바꾸면 먼저 실행한 요청이 커밋할 때까지 두 번째 요청은 기다립니다. 잠금을 가진 세션이 SQL 실행을 이미 끝냈다면 실행 중인 쿼리 목록만으로는 원인을 찾기 어렵습니다. 콘솔에서 대기 중인 세션과 잠금을 가진 세션을 함께 보여 주도록 MySQL의 `data_lock_waits`를 `threads`와 조인했습니다. [잠금 조회 코드][lock-adapter]

로컬 MySQL에서 네 세션이 같은 행을 갱신하도록 했습니다. 대기 시간은 180ms로 고정하고, 대기가 잠금 획득 전인지 후인지만 바꿨습니다. 잠금을 쥔 채 기다리면 다음 요청도 밀리지만, 잠금을 잡기 전에는 여러 요청이 동시에 기다릴 수 있습니다.

| 실험 조건 | 쓰기 p95 | 커밋 완료 |
| --- | ---: | ---: |
| 잠금 획득 후 180ms 지연 | 778.48ms | 48 / 48 |
| 잠금 획득 전 180ms 지연 | 220.86ms | 48 / 48 |

[부하 테스트 코드][lock-load] · [측정 결과][lock-measurements]

## 주문과 상품 내역을 함께 읽어야 복원 성공

주문 번호만 살아 있고 상품 내역이 빠지면 출고를 재개하기 어렵습니다. 백업을 만든 Go Agent가 덤프를 임시 MySQL 스키마에 복원한 뒤 필수 테이블과 행 수를 조회하도록 했습니다. 샘플 백업에서 주문과 상품 내역을 모두 조회했고, 결과가 콘솔과 API에 같은 내용으로 표시됐습니다. [테이블 검증 코드][restore-verifier] · [복원 결과][restore-image]

행 수만으로는 값이 바뀐 파일을 찾기 어렵습니다. 주문 금액 `10000`이 `90000`으로 바뀌어도 파일 크기와 행 수는 같습니다. 덤프 생성 시 기록한 SHA-256을 복원 직전에 다시 계산했습니다. 같은 크기로 내용을 바꾼 테스트에서는 해시가 달라져 임시 스키마를 만들기 전에 중단했고, MySQL 명령은 호출하지 않았습니다. [파일 검증 코드][restore-runner] · [손상 재현 테스트][checksum-test]

## 잘못된 삭제 직전까지 주문 복구

백업에 1번 주문이 있고 그 뒤에 2번과 3번이 들어왔다고 가정했습니다. 직원이 3번을 실수로 지웠다면 백업만 복원해서는 2번과 3번을 되살릴 수 없습니다. MySQL의 변경 기록인 바이너리 로그에서 두 주문의 등록을 다시 적용하고, 삭제가 실행되기 직전에 멈춰야 합니다.

![백업 이후 정상 등록된 2·3번 주문을 적용하고, 3번 주문 삭제 직전에 멈추는 시점 복구 흐름](../../assets/projects/db-fleet-ops/recovery-timeline.svg)

`mysqldump`가 백업에 기록한 로그 위치부터 재생하면 이미 복원한 1번 주문을 다시 넣지 않습니다. 실험에서는 삭제 직전 위치를 `mysqlbinlog --stop-position`에 넘겼습니다. 복구 스크립트는 별도 MySQL에서 1·2·3번의 ID와 값이 맞는지, 삭제 이후에 들어온 4번이 빠졌는지 확인합니다. [시점 복구 스크립트][pitr-script]

## 백업 명령이 끝나기 전에도 Agent가 응답

백업을 20초 지연시키자 Agent의 생존 신호 간격이 최대 21초까지 늘었습니다. 중앙 서버는 신호가 끊긴 동안 Agent가 백업 중인지 종료됐는지 알기 어렵습니다. Go에서 신호 전송을 별도 goroutine으로 나누자 최대 간격이 2초로 줄었고 백업도 완료됐습니다. [Agent 실행 코드][agent-loop] · [지연 재현 테스트][heartbeat-test]

재시도 중에 앞선 백업 명령이 살아 있으면 두 시도가 같은 DB 자원을 씁니다. 실행권을 뜻하는 Lease가 끝나면 Go의 `context`를 취소해 `exec.CommandContext`로 실행한 `mysqldump`까지 멈추게 했습니다. 주기적으로 신호를 보내면서 작업 단위로 외부 명령을 취소할 수 있다는 점이 Go를 고른 이유입니다. [Go Agent 설계][agent-adr] · [실행권 취소 코드][agent-lease]

## 같은 완료 보고로 복원 작업이 두 번 생기지 않게 처리

서버가 백업 완료를 기록한 다음 응답이 끊기면 Agent는 결과가 저장됐는지 알 수 없습니다. 같은 보고를 다시 받았을 때 실행 시도 번호, 보고 ID, 성공·실패 유형, 내용 해시가 일치하면 저장한 결과를 반환하도록 했습니다. 첫 응답만 끊고 같은 보고를 다시 보낸 테스트에서 서버는 HTTP 200을 반환했고, 복원 검증 작업은 하나만 생성됐습니다. [결과 접수 코드][report-service] · [응답 유실 테스트][report-test]

### 검증 범위

성능 수치는 로컬에서 같은 행을 갱신한 실험 결과입니다. 복원은 샘플 데이터로 검증했습니다. 대용량 복원, 원본과 복원본의 행별 대조, 여러 로그 파일을 잇는 시점 복구는 검증 범위에 포함하지 않았습니다.

[lock-adapter]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/main/java/com/dbfleetops/health/infra/MySqlDiagnosticAdapter.java#L309-L332
[lock-load]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/src/test/java/com/dbfleetops/health/infra/MySqlLockWaitIntegrationTest.java#L145
[lock-measurements]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/9-mysql-lock-measurements.jpg
[agent-adr]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/docs/4-중앙-관제-서버와-Go-Agent-분리-구조.md#5-현장-실행기의-go-선택
[agent-loop]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/agent-go/internal/application/agent_service.go#L334-L384
[agent-lease]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/agent-go/internal/application/agent_service.go#L194-L228
[heartbeat-test]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/failureTest/java/com/dbfleetops/failure/scenario/AgentFailureTest.java#L65-L87
[report-service]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/main/java/com/dbfleetops/operation/task/application/service/TaskReportService.java#L47-L113
[report-test]: https://github.com/hsjni0110/db-fleet-ops/blob/e4c738d5ed2f5cf53a7433c8bbb62284837668/src/failureTest/java/com/dbfleetops/failure/scenario/AgentFailureTest.java#L139-L166
[restore-verifier]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_verifier.go
[restore-runner]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_runner.go#L101-L222
[restore-image]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/docs/images/7-restore-verify.jpg
[checksum-test]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/agent-go/internal/infra/restore/mysql_restore_runner_test.go
[pitr-script]: https://github.com/hsjni0110/db-fleet-ops/blob/37857bf45f6df518f197325db390447bcbea7fd9/scripts/mysql-pitr-rehearsal.py#L54-L81
