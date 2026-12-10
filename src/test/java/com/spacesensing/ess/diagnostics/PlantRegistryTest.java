package com.spacesensing.ess.diagnostics;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import java.nio.file.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

class PlantRegistryTest {
    @TempDir Path directory;
    @Test void persistsAndRejectsDuplicateAndInvalidIds() throws Exception {
        PlantRegistry registry = new PlantRegistry(directory);
        assertThat(registry.available("SM-TEST-01")).isTrue();
        assertThat(registry.register("SM-TEST-01")).isTrue();
        PlantRegistry restarted = new PlantRegistry(directory);
        assertThat(restarted.available("SM-TEST-01")).isFalse();
        assertThat(restarted.register("SM-TEST-01")).isFalse();
        assertThatThrownBy(() -> registry.register("../bad")).isInstanceOf(IllegalArgumentException.class);
    }
    @Test void concurrentRegistrationHasOneWinner() throws Exception {
        var executor = Executors.newFixedThreadPool(2);
        try {
            Callable<Boolean> register = () -> new PlantRegistry(directory).register("P1");
            var results = executor.invokeAll(java.util.List.of(register,register));
            assertThat(results.get(0).get() ^ results.get(1).get()).isTrue();
        } finally { executor.shutdownNow(); }
    }
    @Test void storageFailureDoesNotBecomeSuccess() throws Exception {
        Path file = Files.createFile(directory.resolve("not-a-directory"));
        assertThatThrownBy(() -> new PlantRegistry(file).register("P1")).isInstanceOf(java.io.IOException.class);
    }
}
