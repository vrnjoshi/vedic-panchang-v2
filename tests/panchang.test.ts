import { describe, it } from 'node:test';
import assert from 'node:assert';
import { calculatePanchang, normalizeAngle, getPositionsForJD } from '../src/utils/panchang';

describe('Vedic Lunisolar Panchang Calculations', () => {

  describe('Lunisolar Month (Māsa) & Pūrṇimānta vs Amānta Traditions', () => {
    it('accurately identifies Ashvina month for October 23, 2026', () => {
      const date = new Date('2026-10-23T12:00:00Z');
      const panchang = calculatePanchang(date);

      // On Oct 23, 2026, the moon is waxing (Shukla Paksha)
      // Both Purnimanta and Amanta agree on Ashvina (Ashwin)
      assert.strictEqual(panchang.maasEn, 'Ashwin');
      assert.strictEqual(panchang.maas, 'आश्विन');
      assert.strictEqual(panchang.maasPurnimantaEn, 'Ashwin');
      assert.strictEqual(panchang.maasAmantaEn, 'Ashwin');
      assert.strictEqual(panchang.isSameMaas, true);
      assert.ok(panchang.pakshaEn.includes('Shukla'));
    });

    it('confirms both traditions agree during Shukla Paksha (waxing phase)', () => {
      // Test dates in Shukla Paksha
      const dates = [
        new Date('2026-10-15T12:00:00Z'),
        new Date('2026-10-20T12:00:00Z'),
        new Date('2026-10-25T12:00:00Z'),
      ];

      for (const d of dates) {
        const p = calculatePanchang(d);
        assert.strictEqual(p.isSameMaas, true, `Expected same maas during Shukla on ${d.toISOString()}`);
        assert.strictEqual(p.maasPurnimantaEn, p.maasAmantaEn);
      }
    });

    it('differentiates Purnimanta and Amanta during Krishna Paksha (waning phase)', () => {
      // After Ashvina Purnima (Oct 26, 2026), Krishna Paksha begins:
      // Purnimanta system advances to Kartika.
      // Amanta system continues Ashvina until the next Amavasya (New Moon).
      const krishnaDate = new Date('2026-10-28T12:00:00Z');
      const p = calculatePanchang(krishnaDate);

      assert.ok(p.pakshaEn.includes('Krishna'));
      assert.strictEqual(p.isSameMaas, false);
      assert.strictEqual(p.maasPurnimantaEn, 'Kartika');
      assert.strictEqual(p.maasAmantaEn, 'Ashwin');
      // The default display in North Indian tradition defaults to Purnimanta
      assert.strictEqual(p.maasEn, 'Kartika');
    });

    it('re-synchronizes both traditions at the next Shukla Paksha (Kartika)', () => {
      // After New Moon in November 2026, both systems enter Kartika Shukla Paksha
      const nextShuklaDate = new Date('2026-11-15T12:00:00Z');
      const p = calculatePanchang(nextShuklaDate);

      assert.ok(p.pakshaEn.includes('Shukla'));
      assert.strictEqual(p.isSameMaas, true);
      assert.strictEqual(p.maasPurnimantaEn, 'Kartika');
      assert.strictEqual(p.maasAmantaEn, 'Kartika');
    });
  });

  describe('Lunisolar Trinity: Māsa, Pakṣa, and Tithi', () => {
    it('correctly calculates Tithi index from relative Moon-Sun elongation (12° per Tithi)', () => {
      const date = new Date('2026-10-23T12:00:00Z');
      const p = calculatePanchang(date);

      const relAngle = p.angles.relative;
      assert.ok(relAngle >= 0 && relAngle < 360, 'Relative angle must be in [0, 360)');

      const expectedTithiNum = Math.floor(relAngle / 12) + 1;
      const expectedTithiInPaksha = expectedTithiNum > 15 ? expectedTithiNum - 15 : expectedTithiNum;
      
      assert.strictEqual(p.tithi.number, expectedTithiInPaksha);
      assert.ok(p.tithi.progressPercent >= 0 && p.tithi.progressPercent <= 100);
    });

    it('maps Paksha correctly according to lunar elongation', () => {
      // Shukla Paksha: 0° <= Δθ < 180°
      const shuklaDate = new Date('2026-10-20T12:00:00Z');
      const pShukla = calculatePanchang(shuklaDate);
      assert.ok(pShukla.angles.relative < 180);
      assert.ok(pShukla.pakshaEn.includes('Shukla'));

      // Krishna Paksha: 180° <= Δθ < 360°
      const krishnaDate = new Date('2026-10-28T12:00:00Z');
      const pKrishna = calculatePanchang(krishnaDate);
      assert.ok(pKrishna.angles.relative >= 180);
      assert.ok(pKrishna.pakshaEn.includes('Krishna'));
    });
  });

  describe('Sidereal Astronomy & Nakshatra', () => {
    it('computes valid Lahiri Ayanamsa and sidereal coordinates', () => {
      const date = new Date('2026-10-23T12:00:00Z');
      const p = calculatePanchang(date);

      // Lahiri ayanamsa for 2026 is approximately 24.2°
      assert.ok(p.angles.ayanamsa >= 24.0 && p.angles.ayanamsa <= 24.5, `Ayanamsa ${p.angles.ayanamsa} out of range`);

      // Moon sidereal position matches the active nakshatra (each nakshatra is 13°20' = 13.3333°)
      const expectedNakshatraIndex = Math.floor(p.angles.moonSidereal / (360 / 27));
      assert.strictEqual(p.nakshatra.index, expectedNakshatraIndex);
      assert.ok(p.nakshatra.pada >= 1 && p.nakshatra.pada <= 4);
    });

    it('computes valid 27 nakshatras across the zodiac', () => {
      const date = new Date('2026-10-23T12:00:00Z');
      const p = calculatePanchang(date);
      assert.ok(p.nakshatra.index >= 0 && p.nakshatra.index <= 26);
      assert.ok(p.nakshatra.name.length > 0);
      assert.ok(p.nakshatra.nameEn.length > 0);
      assert.ok(p.nakshatra.lordEn.length > 0);
    });
  });

  describe('Astronomical Basis: 11-Day Lunar vs Solar Discrepancy', () => {
    it('verifies that a 12-month lunar year is ~11 days shorter than a solar year', () => {
      const SYNODIC_MONTH_DAYS = 29.53058867; // mean synodic lunar month
      const SOLAR_YEAR_DAYS = 365.24219;     // mean tropical solar year

      const lunarYearDays = 12 * SYNODIC_MONTH_DAYS;
      const differenceDays = SOLAR_YEAR_DAYS - lunarYearDays;

      // The exact difference is ~10.875 days, commonly rounded to ~11 days
      assert.ok(Math.abs(differenceDays - 10.875) < 0.1, `Expected ~10.88 days difference, got ${differenceDays}`);
      assert.strictEqual(Math.round(differenceDays), 11, 'Difference rounds to 11 days');
    });
  });

  describe('Math & Trigonometric Helpers', () => {
    it('normalizes negative and overflowing angles to [0, 360)', () => {
      assert.strictEqual(normalizeAngle(0), 0);
      assert.strictEqual(normalizeAngle(360), 0);
      assert.strictEqual(normalizeAngle(720), 0);
      assert.strictEqual(normalizeAngle(450), 90);
      assert.strictEqual(normalizeAngle(-90), 270);
      assert.strictEqual(normalizeAngle(-370), 350);
    });
  });

});
