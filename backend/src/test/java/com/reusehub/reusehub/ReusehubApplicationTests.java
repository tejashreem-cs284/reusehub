package com.reusehub.reusehub;

import com.reusehub.reusehub.util.Geo;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ReusehubApplicationTests {

    @Test
    void haversineDistanceIsRoughlyCorrect() {
        // Koramangala -> Indiranagar, Bengaluru: about 5 km
        double km = Geo.distanceKm(12.9352, 77.6245, 12.9784, 77.6408);
        assertEquals(5.0, km, 1.0);
    }

    @Test
    void distanceToSelfIsZero() {
        assertEquals(0.0, Geo.distanceKm(12.9, 77.6, 12.9, 77.6), 0.0001);
    }
}
