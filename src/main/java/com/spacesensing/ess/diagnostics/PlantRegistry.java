package com.spacesensing.ess.diagnostics;

import java.io.IOException;
import java.nio.file.*;

/**
 * 발전소 ID별 빈 .registered 파일의 존재로 등록 여부를 기록한다.
 * 측정 데이터 DB와는 별개이며, 같은 저장 경로를 유지하면 앱 재시작 후에도 등록이 남는다.
 * 파일 시스템 저장이므로 서버 이전/컨테이너 재생성 시 이 디렉터리를 별도로 보존해야 한다.
 */
final class PlantRegistry {
    private final Path directory;
    PlantRegistry(Path directory) { this.directory = directory; }
    private Path marker(String plant) {
        // ID를 파일명으로 사용하므로 ../, 경로 구분자 등을 차단한다.
        if (!plant.matches("[A-Za-z0-9_-]{1,128}")) throw new IllegalArgumentException("Invalid plant ID");
        return directory.resolve(plant + ".registered");
    }
    boolean available(String plant) throws IOException {
        Files.createDirectories(directory);
        Path path = marker(plant);
        if (Files.exists(path)) return false;
        // exists=false가 반드시 '없음'은 아니다(권한 문제 등).
        // 존재 여부를 확인할 수 없다면 사용 가능하다고 응답하지 않는다.
        if (!Files.notExists(path)) throw new IOException("Cannot inspect registry");
        return true;
    }
    boolean register(String plant) throws IOException {
        Files.createDirectories(directory);
        // '존재 확인 후 생성'은 동시 요청에 취약하다. createFile의 원자적 생성으로 한 요청만 성공시킨다.
        // CHK=true는 예약이 아니므로 REG 시점에는 다른 요청이 먼저 등록했을 수 있다.
        try { Files.createFile(marker(plant)); return true; }
        catch (FileAlreadyExistsException e) { return false; }
    }
}
