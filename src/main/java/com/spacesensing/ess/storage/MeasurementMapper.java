package com.spacesensing.ess.storage;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** MQTT 필드 이름을 ERD의 camelCase 컬럼과 하위 측정행으로 변환한다. */
public final class MeasurementMapper {
    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS).build();
    private static final Set<String> TEXT = Set.of("phase_type", "fault_status", "warn_status", "charge_state");
    private static final Set<String> INTEGER = Set.of("software_version", "bms_connection_status", "run_state",
            "source_terminal_status", "energy_flow_status", "parallel_status", "bms_comm_status",
            "bms_network_status", "bms_fault_status", "bms_warn_status", "pd_event_cnt", "pd_status",
            "arc_status", "insulation_status");
    private static final String PCS = "phase_type software_version bms_connection_status run_state "
            + "source_terminal_status energy_flow_status parallel_status fault_status warn_status "
            + "battery_positive_volt battery_positive_curr battery_negative_volt battery_negative_curr "
            + "battery_capacity_rate battery_power charge_state";
    private static final String BMS = "bms_volt bms_curr soc soh bms_temperature bms_cv_point "
            + "bms_rated_capacity bms_current_capacity bms_comm_status bms_network_status bms_fault_status bms_warn_status";
    private static final String PV = "pv_power pv_daily_energy pv_total_energy";
    private static final String EDGE = "tev_level pd_event_cnt pd_status e_field_level m_field_level "
            + "arc_status insulation_resistance insulation_status";

    private MeasurementMapper() { }

    public record Row(String table, Map<String, Object> values) { }
    public record Measurement(LocalDateTime measuredAt, Map<String, Object> header, List<Row> children) { }

    public static Measurement parse(String type, String payload) {
        Map<?, ?> source = JSON.readValue(payload, Map.class);
        if (source == null || source.isEmpty()) throw new IllegalArgumentException("Empty measurement");
        LocalDateTime measuredAt = null;
        if (source.get("measured_at") != null) {
            measuredAt = OffsetDateTime.parse(source.get("measured_at").toString())
                    .withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
        }
        Map<String, Object> header = fields(source, type.equals("PCS") ? PCS : EDGE);
        List<Row> children = new ArrayList<>();
        if (type.equals("PCS")) {
            String phase = (String) header.get("phaseType");
            if (phase != null && !Set.of("A", "B", "C", "THREE").contains(phase)) {
                throw new IllegalArgumentException("Invalid phase_type");
            }
            addAc(source, phase, children);
            addOptional(children, "pcs_bms_measurement", fields(source, BMS));
            addOptional(children, "pcs_pv_measurement", fields(source, PV));
            for (int channel = 1; channel <= 2; channel++) {
                String prefix = "pv" + channel + "_";
                Map<String, Object> values = new LinkedHashMap<>();
                copy(source, values, prefix + "volt", "voltage");
                copy(source, values, prefix + "curr", "current");
                copy(source, values, prefix + "power", "power");
                copy(source, values, prefix + "charge_curr", "chargeCurrent");
                if (!values.isEmpty()) {
                    values.put("channelNo", channel);
                    children.add(new Row("pcs_pv_channel_measurement", values));
                }
            }
        }
        if (header.isEmpty() && children.isEmpty()) throw new IllegalArgumentException("No known measurements");
        return new Measurement(measuredAt, header, children);
    }

    private static void addAc(Map<?, ?> source, String phase, List<Row> children) {
        for (String circuit : List.of("line", "generator", "load")) {
            Map<String, String> names = new LinkedHashMap<>();
            names.put("volt", "voltage");
            names.put("curr", "current");
            names.put("freq", "frequency");
            names.put(circuit.equals("load") ? "act_power" : "power", "activePower");
            if (circuit.equals("load")) {
                names.put("apparent_power", "apparentPower");
                names.put("rate", "loadRate");
                names.put("power_factor", "powerFactor");
            }
            // 단상 접미사 없는 형식과 규격서의 _a/_b/_c 형식을 같은 행 구조로 변환한다.
            for (String targetPhase : List.of("A", "B", "C")) {
                Map<String, Object> values = new LinkedHashMap<>();
                for (var name : names.entrySet()) {
                    String plain = circuit + "_" + name.getKey();
                    String suffixed = plain + "_" + targetPhase.toLowerCase(java.util.Locale.ROOT);
                    copy(source, values, suffixed, name.getValue());
                    if (source.containsKey(plain)) {
                        if (!Set.of("A", "B", "C").contains(phase == null ? "" : phase)) {
                            throw new IllegalArgumentException("Single phase fields require A/B/C");
                        }
                        if (targetPhase.equals(phase)) {
                            if (source.containsKey(suffixed)) throw new IllegalArgumentException("Ambiguous phase fields");
                            copy(source, values, plain, name.getValue());
                        }
                    }
                }
                if (!values.isEmpty()) {
                    values.put("circuitType", circuit.toUpperCase(java.util.Locale.ROOT));
                    values.put("phase", targetPhase);
                    children.add(new Row("pcs_ac_measurement", values));
                }
            }
        }
    }

    private static Map<String, Object> fields(Map<?, ?> source, String keys) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (String key : keys.split(" ")) {
            String[] parts = key.split("_");
            StringBuilder column = new StringBuilder(parts[0]);
            for (int i = 1; i < parts.length; i++) {
                column.append(Character.toUpperCase(parts[i].charAt(0))).append(parts[i].substring(1));
            }
            copy(source, values, key, column.toString());
        }
        return values;
    }

    private static void copy(Map<?, ?> source, Map<String, Object> target, String key, String column) {
        if (!source.containsKey(key)) return;
        Object value = source.get(key);
        if (value != null) {
            if (TEXT.contains(key)) {
                if (!(value instanceof String)) throw new IllegalArgumentException("Expected text: " + key);
                if ((key.equals("fault_status") || key.equals("warn_status")) && !value.toString().matches("[01]{32}")) {
                    throw new IllegalArgumentException("Invalid status bits");
                }
            } else {
                if (!(value instanceof Number)) throw new IllegalArgumentException("Expected number: " + key);
                BigDecimal number = new BigDecimal(value.toString());
                if (INTEGER.contains(key)) value = number.toBigIntegerExact();
                else value = number;
            }
        }
        target.put(column, value);
    }

    private static void addOptional(List<Row> children, String table, Map<String, Object> values) {
        if (!values.isEmpty()) children.add(new Row(table, values));
    }
}
