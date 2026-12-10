package com.spacesensing.ess.storage;

import java.nio.file.Files;
import java.nio.file.Path;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import static org.assertj.core.api.Assertions.*;

class MeasurementMapperTest {
    @Test
    void mapsAllDocumentPcsFieldsWithoutLosingPhaseOrChannels() throws Exception {
        var json = JsonMapper.builder().build();
        var specs = json.readTree(Files.readString(Path.of("src/main/resources/static/assets/data/mqtt-spec.json")));
        var sample = specs.get(0).get("sample");
        var measurement = MeasurementMapper.parse("PCS", sample.toString());
        assertThat(measurement.header()).hasSize(16);
        assertThat(measurement.children()).hasSize(13);
        int fields = measurement.header().size() + 1;
        for (var child : measurement.children()) {
            int identifiers = switch (child.table()) {
                case "pcs_ac_measurement" -> 2;
                case "pcs_pv_channel_measurement" -> 1;
                default -> 0;
            };
            fields += child.values().size() - identifiers;
        }
        assertThat(fields).isEqualTo(85);
        assertThat(measurement.measuredAt()).isEqualTo(LocalDateTime.of(2026, 9, 17, 5, 30));
    }

    @Test
    void acceptsSinglePhaseAndKeepsZeroAndMissingDistinct() {
        var measurement = MeasurementMapper.parse("PCS", """
            {"phase_type":"B","line_volt":220.123456,"line_curr":0,
             "battery_positive_curr":-1.25,"pv2_power":0}
            """);
        assertThat(measurement.children()).hasSize(2);
        var ac = measurement.children().get(0).values();
        assertThat(ac).containsEntry("phase", "B").containsEntry("voltage", new BigDecimal("220.123456"))
                .containsEntry("current", BigDecimal.ZERO).doesNotContainKey("frequency");
        assertThat(measurement.children().get(1).values()).containsEntry("channelNo", 2);
        assertThat(measurement.header()).containsEntry("batteryPositiveCurr", new BigDecimal("-1.25"));
    }

    @Test
    void rejectsInvalidValuesInsteadOfSavingFabricatedZeroes() {
        assertThatThrownBy(() -> MeasurementMapper.parse("EDGE", "{\"tev_level\":\"bad\"}"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> MeasurementMapper.parse("EDGE", "{\"pd_event_cnt\":1.5}"))
                .isInstanceOf(ArithmeticException.class);
        assertThatThrownBy(() -> MeasurementMapper.parse("PCS", "{\"line_volt\":220}"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> MeasurementMapper.parse("PCS", "{\"phase_type\":\"A\",\"line_volt\":220,\"line_volt_a\":221}"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void mapsAllEdgeFields() {
        var result = MeasurementMapper.parse("EDGE", """
            {"measured_at":"2026-11-13T09:00:00+09:00","tev_level":1,"pd_event_cnt":2,
             "pd_status":0,"e_field_level":3,"m_field_level":4,"arc_status":0,
             "insulation_resistance":5000,"insulation_status":0}
            """);
        assertThat(result.header()).hasSize(8);
        assertThat(result.children()).isEmpty();
        assertThat(result.measuredAt()).isEqualTo(LocalDateTime.of(2026,11,13,0,0));
    }
}
