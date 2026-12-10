> 현재 정책 (2026-11-06): 전체 일반 토픽 구독을 정식 기본 동작으로 유지합니다.
> MQTT_ALL_TOPICS 기본값은 true이며 # 및 $SYS/#를 구독합니다. 임시 모드가 아닙니다.
> 아래 이전 작업 기록의 '임시 허용/테스트 후 복원'은 과거 정책입니다.
> 원문 수신은 경로에 무관하고, 자동 CHK/REG 응답은 기존 DTS 규격에만 적용됩니다.
> 아직 JSON의 필드 의미를 자동으로 해석하거나 임의 경로에 등록 응답하는 기능은 아닙니다.
> 다른 $ 접두사 토픽은 MQTT #에 포함되지 않으므로 별도 구독/ACL이 필요합니다.
# MQTT 테스트 연동 안내

## 현재 구성 (2026-11-05)

상대 EMS → 회사 공유기 TCP 1883 → 192.168.0.97:1883 → Docker Mosquitto → ESS 앱.
일반 MQTT 3.1.1, TLS 미사용, username/password 없는 익명 접속입니다.
.env의 MQTT_USERNAME, MQTT_PASSWORD는 주석 처리하거나 빈 값으로 둡니다.
MQTT_CLIENT_ID는 로그인 계정이 아니므로 유지하고, 다른 클라이언트와 중복시키지 않습니다.

- 발전소: SM-TEST-01
- 앱의 브로커 주소: tcp://127.0.0.1:1883
- 상대에게 전달할 주소: 공유기에 표시되는 현재 WAN IP (192.168.0.97 아님)
- Docker 바인딩: 127.0.0.1:1883 및 192.168.0.97:1883
- 방화벽 허용: 사내망 192.168.0.0/24 및 상대 테스트 서버 116.125.105.25
- 허용 규칙은 Private/Wi-Fi에 적용. 네트워크 프로필이나 어댑터 변경 시 재확인.
- 그 외 IPv4 출발지는 명시적 차단. 상대 IP 변경 시 허용 규칙과 차단 범위를 모두 수정.
- 익명 클라이언트는 역할을 구별할 수 없어 아래 8개 토픽에 동일한 읽기/쓰기 권한이 있음.
- 공유기 Rule disable 체크 해제 및 외부 접속 시험은 별도 수행.

## 토픽과 등록

| 요청/데이터 토픽 | 응답/처리 |
| --- | --- |
| /SMEMS/DTS/CHK/SM-TEST-01/PLANT | /SMEMS/STD/CHK/SM-TEST-01/PLANT, {"available":true/false} |
| /SMEMS/DTS/REG/SM-TEST-01/PLANT | /SMEMS/STD/REG/SM-TEST-01/PLANT, {"registered":true/false} |
| /SMEMS/DTS/DAT/SM-TEST-01/PCS | 최신 상태 수신 |
| /SMEMS/DTS/DAT/SM-TEST-01/EDGE | 최신 상태 수신 |
| /SMEMS/DTS/DAT/SM-TEST-01/METER | 최신 상태 수신 |
| /SMEMS/DTS/EVT/SM-TEST-01/EDGE | 최신 이벤트 수신 |

CHK/REG 요청 본문은 {}. 응답은 QoS 0, retain=false.
미등록 CHK는 available=true, 최초 REG 저장 성공 시 registered=true.
등록 후 CHK는 available=false, 중복 REG는 registered=false.
등록은 infra/mqtt/local/plant-registry/SM-TEST-01.registered 파일로 보존합니다.
MQTT_REGISTRY_DIR로 저장 폴더를 변경할 수 있습니다. 실행 위치는 프로젝트 루트로 유지합니다.
이 파일을 제거하면 등록 기록이 없어지므로 임의 삭제하지 않습니다.
저장 실패 시 성공 응답을 보내지 않으며 /api/test/mqtt의 registrationError에 오류 종류가 표시됩니다.
앱이 실행 중이어야 CHK/REG 응답이 나갑니다. 브로커만 실행해서는 응답하지 않습니다.

DAT/EVT는 토픽별 최신 한 건만 메모리에 유지하며 DB/CSV 이력 저장은 하지 않습니다.
/test는 API를 2초마다 조회합니다. 상대 EMS의 예정 발행 주기는 5초입니다.
HIS/ALM 및 CTL/CTR은 이번 구현 범위에 포함되지 않습니다.

## 실행

Docker Desktop 실행 후 관리자 PowerShell에서:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-mqtt-lan.ps1
```

앱은 한 인스턴스만 실행합니다.

```powershell
.\gradlew.bat bootRun --args="--server.address=127.0.0.1 --server.port=8081"
```

http://127.0.0.1:8081/test 에서 확인합니다. 웹 화면을 외부에 공개할 필요는 없습니다.
start-mqtt.ps1은 로컬 전용 기동입니다. LAN 공개 시 위 prepare-mqtt-lan.ps1을 사용합니다.
.env를 수정하면 앱을 재시작합니다. 브로커 인증은 Mosquitto 설정으로 별도 제어되며 현재 익명 허용으로 반영했습니다.

## 검증

```powershell
node scripts/verify-mqtt.mjs http://127.0.0.1:8081 192.168.0.97
```

익명 연결, DAT/EVT 네 토픽 수신, 다른 발전소 토픽 차단, /test 응답을 검사합니다.
합성 메시지이며 실제 현장 데이터가 아닙니다.
등록 검증은 반드시 별도 --ess.mqtt.registry-dir=build/별도폴더 로 앱을 실행하고
검증 명령 마지막 인자로 new를 전달합니다. 같은 폴더로 재시작 후 existing으로 보존 여부를 검사합니다.
실제 등록 폴더에 new 테스트를 실행하면 상대의 최초 등록을 선점하므로 실행하지 않습니다.

이번 검증에서 최초 등록/중복 거부/재시작 후 유지와 로컬 LAN 주소를 통한 통합 수신을 확인했습니다.
같은 PC의 테스트는 인터넷 경유 방화벽/포트포워딩 검증을 대신하지 않습니다.
최종적으로 상대 EMS의 연결 로그, CHK/REG 응답, 5초 주기 더미 DAT 수신을 확인해야 합니다.

## 2026-11-06 복수 발전소 테스트

발전소 ID 제한을 해제했습니다. ACL과 앱의 DAT/EVT/CHK/REG 구독은 ID 위치에 +를 사용합니다.
예: /SMEMS/DTS/DAT/+/PCS. /SMEMS 구조 밖의 임의 토픽은 허용하지 않습니다.
앱의 MQTT_ALL_PLANTS 기본값은 true이며, false로 설정하면 앱은 MQTT_PLANT_ID만 구독합니다.
브로커 ACL은 별도 설정이므로 앱 설정만 변경해도 브로커 권한이 좁아지지는 않습니다.
CHK/REG는 실제 요청 토픽의 발전소 ID별로 저장/응답합니다.
ID는 영문, 숫자, 밑줄, 하이픈 1~128자입니다.
/test의 실제 수신 목록에는 수신한 토픽이 표시됩니다. 최대 256개 토픽의 최신 메시지를 유지합니다.
OTHER-TEST-01 메시지는 로컬 복수 발전소 검증 데이터이며 상대 EMS 데이터가 아닙니다.

## 2026-11-06 임의 토픽 임시 허용

.env의 MQTT_ALL_TOPICS=true로 # 및 $SYS/#를 구독합니다.
브로커 ACL은 일반 토픽 readwrite #, 시스템 토픽 read $SYS/#입니다.
기존 ACL은 infra/mqtt/acl.restricted에 보존했습니다.
복원하려면 MQTT_ALL_TOPICS=false 설정 후 앱을 재시작하고 acl.restricted를 acl로 복사한 뒤 브로커를 재시작합니다.
/test 상단에서 임의 토픽의 JSON 또는 일반 텍스트를 확인합니다. 메시지 256 KiB 및 256개 토픽 제한은 유지합니다.
규격과 일치하는 CHK/REG 요청만 자동 응답하며 임의 토픽은 관찰만 합니다.
전체 허용 후 상대 smems-link 클라이언트가 /SMEMS/PTS/DAT/SM-TEST-01/PCS 및 EDGE로 발행하는 것을 확인했습니다.
기존 /SMEMS/DTS 경로와 달라 기존 ACL/구독에서 제외되었습니다.

로그: docker logs --tail 100 -f ess-mqtt-dev
연결/구독/발행 상세 로그 활성화. Received PUBLISH는 브로커 수신, Sending PUBLISH는 구독자 전달입니다.
Client ID는 익명 클라이언트의 자칭 식별자이며 인증된 사용자 신원이 아닙니다.
Docker 전달 과정에서 원격 IP가 내부 IP로 표시될 수 있습니다. 본문은 로그에 없으며 /test에서 봅니다.
로그 시간 +0000은 UTC이므로 한국 시간은 9시간을 더합니다.

