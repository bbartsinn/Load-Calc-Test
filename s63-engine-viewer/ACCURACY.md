# Accuracy record — original S63B44O0

Updated December 5, 2026. Scope: original E70 X5 M / E71 X6 M, including the 2011 X5 M. Later S63TU specifications must not be substituted.

## What is verified

| Subject | Verified basis | Source |
| --- | --- | --- |
| Architecture | 90° V8; outboard intake, inboard exhaust; twin in-valley turbochargers | BMW ST902 pp.18–23; 2009 BMW press kit |
| Cylinder dimensions | Bore 89 mm, stroke 88.3 mm, spacing 98 mm | BMW ST902 pp.18–19 |
| Cylinder identification | Vehicle right, front to rear: 1–4. Vehicle left: 5–8 | BMW SI B11 08 15, cylinder card and front-cylinder identification |
| Firing sequence | 1–5–4–8–6–3–7–2 | BMW ST902 p.23 |
| Exhaust pairing | Right turbo: 1/6 and 4/7. Left turbo: 2/8 and 3/5 | BMW ST902 p.22 |
| Coolant inventories | Separate main-engine and low-temperature charge-air systems, with separate expansion reservoirs | BMW ST902 pp.27–29 |
| Charge-air components | Two electric pumps, two on-engine coolers, two external heat exchangers; the external exchanger pair is in series | BMW ST902 pp.27–29 |
| Turbo after-run | A separate electric turbo auxiliary pump can continue cooling after shutdown | Original BMW press kit; BMW E7x/S63 pump documentation |
| Heater pump | Explicitly included in the S63 main-system filling procedure | BMW repair instruction 17 00 039, step 4 |

The analytical four-stroke animation uses two crank revolutions per cycle, one firing event every 90° and camshaft rotation at half crank speed. These are consequences of the engine architecture and firing order. They are not a simulation of its ECU.

## What is approximate or unverified

- Castings, accessory shapes, external placement, wall thicknesses, ports, fasteners and internal oil/water galleries are not factory CAD or measured scan data.
- The complete hose sequence between the two charge-air pumps and two on-engine intercoolers has not been established. The viewer must not assert one pump per bank or an unverified serial/parallel arrangement.
- The auxiliary engine radiator's precise branch connections have not been established. It is shown as part of the main radiator system.
- Valve motion, spark timing, fuel injection, overlap, boost, turbo speed and flow-particle speed are illustrative. Actual VANOS timing depends on operating conditions.
- Head separation is a visual assembly transform. It is not a physical removal sequence or a claim that attached manifolds, timing chains and plumbing could remain connected during removal.
- Transparency exposes modeled internal parts while preserving their assembled locations. It does not represent real transparent material or recovered hidden geometry.
- No accuracy percentage is certified. A claim of “99% accurate” would require defined tolerances and comparison with detailed, licensed OEM geometry or measurement data.

## Source links

1. [BMW ST902 — E70/E71 M Complete Vehicle](https://bmwrepairguide.com/virtual-library/technical-training/ST902-E70-E71-M-Complete-Vehicle.pdf), BMW-authored training manual, 2009, archived mirror.
2. [BMW original X5 M / X6 M press kit](https://newsroom.bmwgroup.com/americas/bmw-m-presents-two-ultra-high-performance-sports-activity-models-the-bmw-x5-m-and-x6-m), 2009.
3. [BMW SI B11 08 15 — N63/S63 valve seal procedure](https://static.nhtsa.gov/odi/tsbs/2018/MC-10149960-9999.pdf), manufacturer document hosted by NHTSA; cylinder reference card on PDF page 17.
4. [BMW S63 cooling-system filling procedure](https://charm.li/BMW/2010/X6%20M%20%28E71%29%20V8-4.4L%20Turbo%20%28S63%29/Repair%20and%20Diagnosis/Engine%2C%20Cooling%20and%20Exhaust/Cooling%20System/Service%20and%20Repair/Procedures/17%2000%20039%20Venting%20Cooling%20System%20and%20Checking%20For%20Water%20Leaks/), original BMW text in an archived service-manual mirror.
5. [BMW E7x/S63 turbo auxiliary pump documentation](https://static.nhtsa.gov/odi/rcl/2012/RCRIT-12V161-7541.pdf), p.2. This supports component identification, not the recall status of any particular vehicle.
6. [BMW ST1116 — N63 engine](https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1116%20N63%20Engine.pdf), baseline architecture only. N63-specific after-run duration, control thresholds and pump ratings are not presented as original S63 calibration.

## Next accuracy work

Replace approximate assemblies with licensed detailed original-S63 CAD or measured geometry. Obtain the original S63 coolant flow diagram establishing every hose, branch and pump sequence before turning the functional cooling overlay into a plumbing model. Validate each geometry replacement against the appropriate build variant and preserve the separation between verified facts and illustrative animation.
