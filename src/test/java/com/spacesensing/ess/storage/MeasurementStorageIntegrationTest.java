package com.spacesensing.ess.storage;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Properties;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import static org.assertj.core.api.Assertions.*;

/** 명시적으로 실행할 때만 실제 MySQL에서 저장 및 롤백을 검증하고 테스트 행을 정리한다. */
@EnabledIfSystemProperty(named = "ess.storage.integration", matches = "true")
class MeasurementStorageIntegrationTest {
    @Test
    void commitsCompleteMeasurementsAndRollsBackPartialWrites() throws Exception {
        Properties env = new Properties();
        try (var reader = Files.newBufferedReader(Path.of(".env"), StandardCharsets.UTF_8)) { env.load(reader); }
        String url = "jdbc:mysql://" + env.getProperty("DB_HOST", "127.0.0.1") + ":"
                + env.getProperty("DB_PORT", "3306") + "/" + env.getProperty("DB_NAME")
                + "?connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true";
        var datasource = new DriverManagerDataSource(url, env.getProperty("DB_USERNAME"), env.getProperty("DB_PASSWORD"));
        var jdbc = new JdbcTemplate(datasource);
        var storage = new MeasurementStorage(jdbc, new DataSourceTransactionManager(datasource), true);
        String plant = "VERIFY-" + UUID.randomUUID().toString();
        String topic = "/SMEMS/PTS/DAT/" + plant + "/PCS";
        try {
            // 정상 단상 저장과 뒤쪽 하위 테이블 INSERT 실패를 함께 검증한다.
            storage.submit(topic, "{\"phase_type\":\"A\",\"line_volt\":220.5,\"soc\":75,\"pv1_power\":100}", Instant.now(), false);
            storage.submit(topic, "{\"phase_type\":\"A\",\"line_volt\":220.5,\"soc\":1000000000}", Instant.now(), false);
            storage.stop();
            assertThat(storage.snapshot()).containsEntry("savedMessages", 1L).containsEntry("failedMessages", 1L);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mqtt_message WHERE topic=? AND parseStatus='SUCCESS'", Integer.class, topic)).isEqualTo(1);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM mqtt_message WHERE topic=? AND parseStatus='FAILED'", Integer.class, topic)).isEqualTo(1);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pcs_measurement p JOIN mqtt_message m ON m.messageId=p.messageId WHERE m.topic=?", Integer.class, topic)).isEqualTo(1);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pcs_ac_measurement a JOIN pcs_measurement p ON p.pcsMeasurementId=a.pcsMeasurementId JOIN mqtt_message m ON m.messageId=p.messageId WHERE m.topic=?", Integer.class, topic)).isEqualTo(1);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM pcs_bms_measurement b JOIN pcs_measurement p ON p.pcsMeasurementId=b.pcsMeasurementId JOIN mqtt_message m ON m.messageId=p.messageId WHERE m.topic=?", Integer.class, topic)).isEqualTo(1);
        } finally {
            storage.stop();
            for (String table : java.util.List.of("pcs_ac_measurement", "pcs_bms_measurement", "pcs_pv_measurement", "pcs_pv_channel_measurement")) {
                jdbc.update("DELETE c FROM " + table + " c JOIN pcs_measurement p ON p.pcsMeasurementId=c.pcsMeasurementId JOIN mqtt_message m ON m.messageId=p.messageId WHERE m.topic=?", topic);
            }
            jdbc.update("DELETE p FROM pcs_measurement p JOIN mqtt_message m ON m.messageId=p.messageId WHERE m.topic=?", topic);
            jdbc.update("DELETE FROM mqtt_message WHERE topic=?", topic);
            jdbc.update("DELETE d FROM device d JOIN plant p ON p.plantId=d.plantId WHERE p.plantCode=?", plant);
            jdbc.update("DELETE FROM plant WHERE plantCode=?", plant);
        }
    }
}
