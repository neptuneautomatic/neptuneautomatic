import { resolveCanonicalCategorySlug } from '@/data/productsData';

export interface CategoryFaqItem {
  question: string;
  answer: string;
}

const PARENT_ALIAS_MAP: Record<string, string> = {
  motors: 'gate-motors',
  parking: 'parking-management-systems',
};

export const CATEGORY_FAQS: Record<string, CategoryFaqItem[]> = {
  'automatic-boom-barrier': [
    {
      question: 'What boom arm lengths and opening speeds are available in Neptune Automatic Boom Barriers?',
      answer:
        'Neptune Automatic Boom Barriers support arm lengths from 2.5 meters up to 8 meters across high-speed toll barriers, commercial parking barriers, and heavy-duty industrial barriers. Brushless DC (BLDC) and electro-hydraulic models deliver opening times from 0.9 seconds for high-throughput toll lanes up to 6.0 seconds for extra-long 8-meter spans.',
    },
    {
      question: 'Can Neptune Automatic Boom Barriers integrate with FASTag, UHF RFID, and ANPR cameras?',
      answer:
        'Yes. Every Neptune boom barrier control board supports standard dry-contact triggers, RS-485, Wiegand, and TCP/IP interfaces for plug-and-play synchronization with NPCI-certified FASTag readers, long-range UHF RFID windshield readers, ANPR license plate cameras, and smart parking ticketing kiosks.',
    },
    {
      question: 'Are Neptune boom barriers rated for 100% continuous 24/7 duty cycles?',
      answer:
        'Yes. Our commercial and toll-grade boom barriers are engineered with 100% continuous duty-cycle brushless or electro-hydraulic drive trains, electrostatic powder-coated cold-rolled steel cabinets, and IP54/IP55 weatherproof protection to withstand heavy Indian traffic and extreme ambient temperatures.',
    },
    {
      question: 'What anti-crush safety mechanisms prevent the boom arm from hitting a vehicle?',
      answer:
        'Neptune boom barriers use multi-layer safety protection: dual inductive ground loop detectors that prevent closing while a vehicle is under the arm, active infrared safety photocell beams, soft-rubber boom edge profiles, and electronic torque auto-reversing sensors that bounce the arm back immediately upon contact.',
    },
    {
      question: 'How does the boom barrier operate during a power failure?',
      answer:
        'All models feature a dedicated manual key-release clutch for effortless manual lifting during blackouts, plus optional 24V DC battery backup or solar/UPS compatibility so critical lanes continue operating automatically without interruption.',
    },
    {
      question: 'What civil foundation and power supply are needed for boom barrier installation?',
      answer:
        'A standard boom barrier requires a reinforced concrete plinth (typically 450 x 450 x 500 mm) with PVC conduits for 230V AC single-phase power, loop coils, and access-control cabling. Mechanical anchoring and commissioning are normally completed within 24 to 48 hours per lane.',
    },
  ],

  'premium-high-security-bollards': [
    {
      question: 'What security ratings are offered across Neptune Automatic Bollards?',
      answer:
        'Neptune Automatic Bollards are available across Traffic-grade perimeter management bollards as well as high-security K4 (M30) and K12 (M50) crash-rated hydraulic bollards engineered to halt hostile vehicles up to 7.5 tonnes with zero perimeter penetration.',
    },
    {
      question: 'How fast do hydraulic automatic bollards raise and lower, including Emergency Fast Operation (EFO)?',
      answer:
        'Standard rising/lowering cycles operate smoothly in 3 to 5 seconds for regular vehicular traffic control. On high-security models equipped with Emergency Fast Operation (EFO), the bollard deploys upward in under 1.0 to 1.5 seconds to block an incoming threat immediately.',
    },
    {
      question: 'Can multiple automatic bollards be synchronized across a wide entrance?',
      answer:
        'Yes. Up to several bollards can be linked to a centralized PLC/hydraulic control cabinet so an entire bank raises or lowers in unison from a single access trigger (RFID, ANPR, guard desk switch, or fire alarm), while supporting individual unit diagnostics.',
    },
    {
      question: 'How do automatic bollards handle monsoon waterlogging and underground drainage?',
      answer:
        'Neptune rising bollards are housed inside heavy-duty galvanized steel underground casings with IP67/IP68 sealed hydraulic actuators, integrated gravel soak-pit bases, and optional submersible sump pump drainage connections to ensure reliable operation during heavy monsoons.',
    },
    {
      question: 'What visibility and pedestrian safety features are built into the bollard cylinder?',
      answer:
        'Each cylinder incorporates a 360-degree high-intensity LED warning crown ring, high-visibility reflective safety tape, acoustic buzzer alerts during motion, and dual inductive loop/photocell interlocks so the bollard cannot rise underneath a stationary vehicle.',
    },
    {
      question: 'What happens to the bollards in case of a power outage or emergency evacuation?',
      answer:
        'Depending on site security policy, bollards can be configured as fail-safe (automatically lowering or releasable via manual hydraulic bypass key for emergency access) or fail-secure (remaining locked upright to preserve perimeter defense) backed by optional UPS/accumulator reserves.',
    },
  ],

  'crash-rated-barrier': [
    {
      question: 'What crash certification does the Neptune NCRB Crash Rated Drop Arm Barrier hold?',
      answer:
        'The Neptune NCRB Series is tested and certified by ARAI in cooperation with an accredited crash test laboratory to ASTM F2656-18 M30-P1 (K4 equivalent), engineered to arrest a 6,800 kg hostile truck at 50 km/h by destroying its front suspension and stopping penetration.',
    },
    {
      question: 'What clear span lengths are available in the NCRB Crash Rated Barrier lineup?',
      answer:
        'The certified NCRB K4 lineup covers four clear opening spans on a single engineered platform: NCRB K4-3 (up to 3 meters), NCRB K4-4 (up to 4 meters), NCRB K4-5 (up to 5 meters), and NCRB K4-6 (up to 6 meters), with motor ratings of 1500W to 2000W.',
    },
    {
      question: 'How does the internal hydraulic power pack benefit installation and maintenance?',
      answer:
        'The NCRB Series integrates a self-contained internal hydraulic power pack inside the heavy-duty drive pedestal, eliminating exposed high-pressure hydraulic hoses across the roadway, reducing acoustic noise, and simplifying periodic servicing.',
    },
    {
      question: 'Can the Crash Rated Barrier integrate with guard-post controls, ANPR, and interlocks?',
      answer:
        'Yes. The PLC control architecture supports push-button guard consoles, sally-port airlock interlocking (preventing both inner and outer gates from opening simultaneously), ANPR cameras, UHF RFID, biometric readers, and LED traffic lights.',
    },
    {
      question: 'What civil foundation work is required for installing a Crash Rated Drop Arm Barrier?',
      answer:
        'Both the main drive pedestal and the heavy-duty catch/rest post require engineered reinforced concrete foundations tied together or anchored according to ARAI test-bed drawings to transfer impact kinetic loads safely into the ground.',
    },
    {
      question: 'Where are Neptune Crash Rated Drop Arm Barriers typically deployed?',
      answer:
        'They protect defense establishments, embassies, nuclear and power substations, seaports, airports, government secretariats, data centers, and high-security logistics hubs requiring certified anti-ram vehicle access control.',
    },
  ],

  'strong-arm-barrier': [
    {
      question: 'What makes the Strong Arm Barrier different from a standard boom barrier and a crash-rated barrier?',
      answer:
        'The Strong Arm Barrier is engineered as a heavy-duty intermediate security barrier—significantly stronger than standard aluminum traffic boom barriers to withstand minor vehicle impacts and harsh weather, without requiring the deep civil foundation of a full crash-rated barrier.',
    },
    {
      question: 'What maximum lane width and traffic duty can the Strong Arm Barrier support?',
      answer:
        'The Neptune Strong Arm Barrier supports clear spans of up to 5 meters and is engineered for 100% continuous heavy traffic cycles across industrial gates, toll lanes, warehouses, and high-security commercial entrances.',
    },
    {
      question: 'Can the Strong Arm Barrier operate reliably in coastal, dusty, or extreme weather conditions?',
      answer:
        'Yes. Its reinforced mechanical chassis, heavy-section boom arm, and weather-sealed enclosure are designed for all-weather outdoor deployment against high winds, heavy rain, dust, and temperature extremes.',
    },
    {
      question: 'Which access control and safety peripherals are compatible with the Strong Arm Barrier?',
      answer:
        'It integrates seamlessly with inductive ground loop detectors, infrared photocells, LED traffic signal lights, long-range UHF RFID readers, FASTag lanes, ANPR cameras, and guard-booth push-button consoles.',
    },
    {
      question: 'How is the Strong Arm Barrier operated manually during a power outage?',
      answer:
        'Like all Neptune vehicular barriers, it includes a secure mechanical manual override release allowing authorized personnel to open or close the reinforced boom arm safely during power interruptions.',
    },
    {
      question: 'Which facilities benefit most from deploying a Strong Arm Barrier?',
      answer:
        'Factories, logistics parks, container freight stations, mining gates, power plants, and commercial campuses seeking extra impact deterrence against careless or unauthorized low-speed vehicle nudging.',
    },
  ],

  'electromechanical-operators': [
    {
      question: 'Which types of swing gates can Neptune Electromechanical Operators automate?',
      answer:
        'Our electromechanical lineup includes articulated arm operators (ideal for wide brick/stone pillars), linear screw-drive operators for wrought-iron or steel leaf gates, and invisible underground operators for architectural residential and commercial swing gates.',
    },
    {
      question: 'What gate leaf widths and weights are supported by electromechanical swing operators?',
      answer:
        'Depending on the model, Neptune electromechanical swing operators handle individual gate leaves from 1.8 meters up to 5 meters in width, supporting smooth residential and moderate-duty commercial duty cycles.',
    },
    {
      question: 'Do electromechanical operators support inward and outward gate opening?',
      answer:
        'Yes. With appropriate mounting brackets and geometry configuration, our articulated and linear electromechanical actuators can open gates inward into the property or outward where driveway space is limited.',
    },
    {
      question: 'How do anti-crush and obstacle-detection safety features work?',
      answer:
        '24V DC and microprocessor-controlled models continuously monitor motor current/encoder feedback and work alongside external infrared photocells so the gate stops or reverses immediately if a person, pet, or vehicle is detected.',
    },
    {
      question: 'Can these operators run on battery backup during residential or office power cuts?',
      answer:
        'Yes. 24V DC electromechanical models support dedicated rechargeable backup batteries inside the control cabinet, and every actuator includes a keyed manual clutch release for instant manual operation.',
    },
    {
      question: 'Can I open my swing gate using remote controls, intercoms, or smartphone access?',
      answer:
        'Yes. Neptune electromechanical operators pair with rolling-code radio remotes, GSM/mobile relays, video door phones, RFID keypads, and inductive exit loops for automatic exit.',
    },
  ],

  'hydraulic-operators': [
    {
      question: 'When should I choose a Hydraulic Operator instead of an Electromechanical Operator?',
      answer:
        'Hydraulic operators are the preferred choice for heavy, solid-paneled, or wide swing gates (up to 7 meters per leaf) and high-frequency commercial, residential society, or industrial entrances requiring 100% continuous duty and superior wind-load resistance.',
    },
    {
      question: 'How do Neptune Hydraulic Operators maintain silent operation and long service life?',
      answer:
        'All internal gears, pistons, and valves operate permanently submerged in high-grade hydraulic oil, eliminating dry mechanical friction, providing natural hydraulic cushioning at open/close limits, and ensuring quiet operation over hundreds of thousands of cycles.',
    },
    {
      question: 'What hydraulic locking options are available when the gate is closed?',
      answer:
        'Models are available with bi-directional hydraulic locking (holding the gate rigidly closed without needing an auxiliary electric lock on standard spans), opening-only lock, or non-locking configurations paired with heavy electromagnetic/solenoid gate locks for extra-wide leaves.',
    },
    {
      question: 'How does pressure-bypass valve safety protect against crushing hazards?',
      answer:
        'Built-in twin anti-crush hydraulic bypass valves limit thrust force dynamically and work in tandem with external safety photocells and sensitive edge strips to protect vehicles and pedestrians.',
    },
    {
      question: 'Are Neptune Hydraulic Operators suitable for heavy outdoor exposure?',
      answer:
        'Yes. Precision die-cast aluminum bodies, anodized corrosion-resistant finishes, and IP55/IP67 sealing allow continuous operation across coastal humidity, monsoon rain, dust, and severe summer heat.',
    },
    {
      question: 'How is a hydraulic swing gate opened manually if power is lost?',
      answer:
        'Each hydraulic actuator has a protected triangular/hexagonal key release valve that bypasses oil pressure internally, allowing effortless manual swinging of even heavy multi-hundred-kilogram gates.',
    },
  ],

  'sliding-gate-operators': [
    {
      question: 'What maximum gate weights can Neptune Sliding Gate Operators handle?',
      answer:
        'Neptune Sliding Gate Operators cover every gate weight class from 400 kg residential sliding gates up to 4,000 kg ultra-heavy industrial and cantilever factory gates powered by high-torque single-phase and 3-phase oil-bath gearmotors.',
    },
    {
      question: 'Why are oil-bath sliding motors recommended for heavy commercial and industrial gates?',
      answer:
        'Continuous oil-bath lubrication dissipates motor heat rapidly during intensive multi-shift duty, prevents gear tooth wear on steel rack-and-pinion drives, and extends operator life far beyond grease-lubricated motors.',
    },
    {
      question: 'What type of limit switches do Neptune sliding motors use?',
      answer:
        'Depending on the series, our operators use precision mechanical, magnetic, or inductive non-contact limit switches that resist mud, snow, and debris on the gate track for repeatable soft-stop positioning.',
    },
    {
      question: 'Can sliding gate operators integrate with UHF RFID, loop detectors, and safety photocells?',
      answer:
        'Yes. Control boards include dedicated terminals for safety photocell beams (reversing on obstruction), ground inductive loops for automatic free exit, flashing warning beacons, and access control triggers.',
    },
    {
      question: 'How do sliding motors prevent unauthorized forced opening of the gate?',
      answer:
        'Irreversible self-locking worm/helical gearboxes hold the gate firmly locked against the rack when stopped, preventing manual prying without the authorized security release key.',
    },
    {
      question: 'Do Neptune sliding gate motors support soft-start and soft-stop speed control?',
      answer:
        'Yes. Electronic inverter/microprocessor control boards regulate acceleration and deceleration curves smoothly to eliminate slamming at end-of-travel and protect the gate bearings and rack.',
    },
  ],

  'uhf-reader-rfid-long-range': [
    {
      question: 'What read range do Neptune Long Range UHF RFID Readers achieve for vehicle access?',
      answer:
        'Neptune UHF RFID readers deliver reliable hands-free vehicle identification at distances up to 10–12 meters (adjustable per lane), allowing drivers to pass through boom barriers or automated gates without rolling down windows.',
    },
    {
      question: 'Which frequency bands and tag standards are supported?',
      answer:
        'Our readers operate in the 865–868 MHz (India/ETSI) and 902–928 MHz (FCC) UHF bands, supporting ISO 18000-6C / EPC Class 1 Gen 2 passive windshield tags, headlamp tags, and dual-tech employee smart cards.',
    },
    {
      question: 'How do UHF readers prevent cross-lane interference in multi-lane entry/exit plazas?',
      answer:
        'Directional circularly/linearly polarized antennas with configurable RF output power (dBm) and software-controlled read zones/RSSI filtering ensure adjacent entry and exit lanes do not cross-trigger neighboring barriers.',
    },
    {
      question: 'Can UHF RFID readers read through metallic or UV-tinted car windshields?',
      answer:
        'Yes—for vehicles with metallized heat-reflective windshields, we supply specialized outdoor weatherproof UHF headlamp/bumper tags alongside standard tamper-evident windshield stickers.',
    },
    {
      question: 'What communication protocols connect the UHF reader to barrier controllers or software?',
      answer:
        'Readers provide Wiegand 26/34, RS-485, RS-232, TCP/IP Ethernet, and relay trigger outputs for direct connection to access controllers, boom barriers, or cloud parking management software.',
    },
    {
      question: 'Are Neptune Long Range UHF Readers weatherproof for outdoor gate poles?',
      answer:
        'Yes. Housings are IP65/IP66 weather-sealed with UV-stabilized enclosures and heavy-duty pole-mount tilt brackets built for year-round outdoor exposure.',
    },
  ],

  'proximity-readers': [
    {
      question: 'Which smart card technologies are supported by Neptune Proximity Readers?',
      answer:
        'Our readers support 125 kHz EM proximity cards as well as 13.56 MHz MIFARE Classic, MIFARE DESFire EV1/EV2, NFC mobile credentials, and multi-technology cards depending on the selected model.',
    },
    {
      question: 'Can these readers be installed directly onto pedestrian turnstiles, flap barriers, and parking columns?',
      answer:
        'Yes. Their compact mullion and flush-mount form factors fit cleanly inside Neptune tripod turnstiles, flap barrier top covers, swing gate pedestals, and outdoor gooseneck parking posts.',
    },
    {
      question: 'What interface protocols do Neptune Proximity Readers use to communicate with controllers?',
      answer:
        'Readers output standard Wiegand 26/34-bit, RS-485, or OSDP v2 (Open Supervised Device Protocol) for encrypted bidirectional communication with access control panels and parking servers.',
    },
    {
      question: 'Are Neptune Proximity Readers suitable for outdoor rain and dust exposure?',
      answer:
        'Yes. Epoxy-potted electronics inside IP65/IP66 rated housings protect internal circuitry against monsoon moisture, condensation, and dust.',
    },
    {
      question: 'How do proximity readers provide visual and audible feedback to users?',
      answer:
        'High-brightness bi-color (red/green) LED indicators and an internal piezoelectric buzzer give instant visual and audio confirmation upon valid card presentation or access denial.',
    },
    {
      question: 'Can proximity readers work with existing corporate employee ID badges?',
      answer:
        'Yes. By matching card frequency and data format (Wiegand/MIFARE/DESFire), Neptune readers integrate directly with your existing employee badge ecosystem without reissuing cards.',
    },
  ],

  'tripod-turnstiles': [
    {
      question: 'What throughput capacity do Neptune Tripod Turnstiles handle per minute?',
      answer:
        'Neptune Tripod Turnstiles process 25 to 35 pedestrians per minute in controlled single-person verification mode, preventing tailgating while keeping shift changes and lobby entry moving smoothly.',
    },
    {
      question: 'How does the drop-arm fail-safe feature work during emergencies or power outages?',
      answer:
        'Equipped with an electromagnetic drop-arm solenoid, the horizontal barrier arm automatically collapses downward when fire alarm signals trigger or main power fails, creating a completely clear emergency exit corridor.',
    },
    {
      question: 'What stainless steel grade and durability rating are used in Neptune Tripod Turnstiles?',
      answer:
        'Cabinets and arms are crafted from heavy-gauge brushed AISI 304 (with AISI 316 marine-grade options) stainless steel, engineered for 3 to 5 million Mean Cycles Between Failures (MCBF).',
    },
    {
      question: 'Can tripod turnstiles integrate with biometric fingerprint, face recognition, RFID, and QR scanners?',
      answer:
        'Yes. Top and front mounting plates accommodate RFID smart card readers, optical/capacitive fingerprint scanners, 3D facial recognition terminals, and barcode/QR visitor ticket readers.',
    },
    {
      question: 'Are Neptune Tripod Turnstiles suitable for semi-outdoor or covered exterior installations?',
      answer:
        'Yes. With IP54/IP55 environmental protection, sealed drainage channels, and weather-resistant electronics, they perform reliably at stadium concourses, factory gates, and transit stations.',
    },
    {
      question: 'Do tripod turnstiles support bi-directional entry and exit in a single lane?',
      answer:
        'Yes. Each lane can be configured for controlled bi-directional access (authentication required both ways), free exit with controlled entry, or single-direction passage.',
    },
  ],

  'flap-barrier': [
    {
      question: 'How fast do Neptune Flap Barriers open, and what throughput do they achieve?',
      answer:
        'Driven by 24V brushless DC servo motors, Neptune Flap Barriers retract wings in 0.25 to 0.5 seconds, delivering high-speed throughput of 35 to 45+ passengers per minute for metro concourses and corporate headquarters.',
    },
    {
      question: 'How do flap barriers prevent tailgating and unauthorized passage?',
      answer:
        'Multi-pair infrared optical sensor curtains track each person continuously through the lane, detecting tailgating, reverse entry, or climbing attempts and immediately triggering visual/audible security alarms.',
    },
    {
      question: 'Do you offer wide-lane flap barriers for wheelchairs and luggage accessibility?',
      answer:
        'Yes. Alongside standard 550–600 mm lanes, wide-aisle models provide up to 900–1,000 mm clear passage widths compliant with ADA/universal accessibility standards.',
    },
    {
      question: 'What happens to the retractable flaps during a fire alarm or power failure?',
      answer:
        'Upon receiving a fire alarm dry-contact signal or losing AC power, the flaps automatically retract fully inside the stainless steel cabinets (supported by internal backup capacitors/batteries) to guarantee unobstructed emergency evacuation.',
    },
    {
      question: 'What materials are used for the cabinet and barrier wings?',
      answer:
        'Cabinets are precision laser-cut from brushed AISI 304/316 stainless steel, paired with impact-resistant acrylic or tempered glass retractable wings featuring LED directional status icons.',
    },
    {
      question: 'Can flap barriers integrate with visitor QR codes, HRMS attendance, and elevator destination dispatch?',
      answer:
        'Yes. Standard TCP/IP, RS-485, and Wiegand interfaces connect seamlessly with visitor management QR kiosks, corporate HRMS/ERP attendance, and smart elevator destination control systems.',
    },
  ],

  'swing-barriers': [
    {
      question: 'Why choose Swing Barriers (Optical Speed Gates) over Flap Barriers for corporate lobbies?',
      answer:
        'Swing Barriers feature sleek, slim-profile pedestals with motorized tempered glass or acrylic swing wings that deliver an architectural luxury aesthetic, ultra-quiet motion, and flexible wide lanes (up to 900–1,000 mm) ideal for prestigious corporate headquarters.',
    },
    {
      question: 'What pedestrian throughput and opening speed do Neptune Swing Barriers deliver?',
      answer:
        'Brushless servo drives swing the barrier leaves open in 0.3 to 0.6 seconds, supporting 35 to 45 passages per minute with smooth, zero-impact deceleration.',
    },
    {
      question: 'How do Swing Barriers ensure safety for users carrying bags or wheelchairs?',
      answer:
        'Multiple infrared anti-pinch and tailgating detection beams prevent the glass wings from closing while anyone remains inside the detection zone, and torque-limiting servo drives stop immediately upon contact.',
    },
    {
      question: 'Can Swing Barriers be fitted with tall glass wings to deter jumping over?',
      answer:
        'Yes. Wing heights can be customized from standard waist height (900 mm) up to full-barrier high-glass panels (1,500–1,800 mm) for enhanced lobby security without sacrificing visual transparency.',
    },
    {
      question: 'Do Swing Barriers integrate with facial recognition and mobile BLE/NFC credentials?',
      answer:
        'Yes. Pedestal tops and stainless steel side brackets cleanly house contactless 3D facial terminals, QR/barcode readers, NFC/BLE smartphone readers, and MIFARE/DESFire card readers.',
    },
    {
      question: 'What fail-safe behavior occurs during a power outage or emergency alarm?',
      answer:
        'Internal backup batteries or fire-alarm interlocks swing the barrier leaves automatically to the open exit position—or allow effortless manual push-open—ensuring safe egress.',
    },
  ],

  'full-height-turnstile': [
    {
      question: 'Where are Neptune Full Height Turnstiles typically installed?',
      answer:
        'Full Height Turnstiles provide unmanned, anti-climb, anti-crawl perimeter security at factories, data centers, defense bases, refineries, ports, prisons, construction sites, and stadium outer perimeters.',
    },
    {
      question: 'Are single-lane and double-lane (dual-rotor) Full Height Turnstiles available?',
      answer:
        'Yes. Neptune supplies both single-rotor space-saving units and interlocking double-rotor (dual-lane) units with 120-degree (3-wing) or 90-degree (4-wing) stainless steel rotor configurations.',
    },
    {
      question: 'Can Full Height Turnstiles withstand continuous outdoor weather exposure?',
      answer:
        'Yes. Built from heavy-duty hot-dip galvanized mild steel or AISI 304/316 brushed stainless steel with waterproof top roof housings and IP65 electronics, they operate year-round in harsh outdoor climates.',
    },
    {
      question: 'How does single-person anti-tailgating control work in a Full Height Turnstile?',
      answer:
        'The mechanical indexing ratchet and rotor wing geometry physically restrict the compartment to one person per authorization signal, preventing piggybacking or passing items/persons over or under the barrier.',
    },
    {
      question: 'Can the turnstile be configured as fail-safe or fail-secure on power loss?',
      answer:
        'Yes. Depending on site perimeter requirements, locking solenoids can be ordered or wired as fail-safe (free rotation in exit direction during emergencies/power cut) or fail-secure (locked both ways with manual mechanical key override).',
    },
    {
      question: 'Which biometric or card authentication systems can be mounted on Full Height Turnstiles?',
      answer:
        'Dedicated weather-shielded mounting boxes on both entry and exit columns support RFID card readers, biometric fingerprint/facial scanners, breathalyzer interlocks, and ESD/PPE compliance testers.',
    },
  ],

  'p-gate': [
    {
      question: 'What is the primary purpose of a Neptune P Gate (Motorized Pedestrian / VIP Swing Gate)?',
      answer:
        'A P Gate is a wide-opening motorized single-wing swing gate designed specifically for wheelchair/PRM (Persons with Reduced Mobility) access, VIP escort passage, material trolleys, and emergency evacuation alongside tripod turnstile or flap barrier banks.',
    },
    {
      question: 'What clear passage width does a P Gate provide?',
      answer:
        'Standard Neptune P Gates deliver clear aisle widths from 900 mm up to 1,200 mm, comfortably exceeding international ADA and accessible building code requirements.',
    },
    {
      question: 'Can the P Gate swing arm be customized with signage or glass panels?',
      answer:
        'Yes. P Gates can be supplied with brushed AISI 304 stainless steel tubular frames with international wheelchair/exit signage plaques or sleek tempered glass infill panels to match adjacent speed gates.',
    },
    {
      question: 'How is a P Gate triggered to open?',
      answer:
        'It opens automatically via a dedicated RFID/biometric reader, a reception guard-desk push button, or automatically upon receiving a fire-alarm emergency signal.',
    },
    {
      question: 'Does the P Gate support bi-directional 90-degree swinging?',
      answer:
        'Yes. Motor-driven models support controlled 90-degree opening in either entry or exit direction with smooth deceleration and programmable auto-close hold timers.',
    },
    {
      question: 'How does the P Gate protect users if someone stands in the swing arc?',
      answer:
        'Built-in electronic torque-limiting encoders reverse or halt the wing on light contact, and external infrared safety photocells can be paired to hold the gate open until the passage clears.',
    },
  ],

  'hostile-vehicle-mitigation': [
    {
      question: 'What products are included in Neptune Hostile Vehicle Mitigation (HVM) systems?',
      answer:
        'Our HVM portfolio includes hydraulic heavy-duty Road Blockers (shallow-mount and deep-mount), electro-hydraulic and electromechanical Tyre Killers, crash-rated rising bollards, and crash-rated drop-arm barriers.',
    },
    {
      question: 'What is the difference between a Road Blocker and a Tyre Killer?',
      answer:
        'A Tyre Killer uses hardened steel spikes to puncture tyres of vehicles attempting unauthorized or wrong-way entry while allowing authorized flow, whereas a hydraulic Road Blocker raises a massive reinforced steel wedge (up to 500–1,000 mm high) to physically arrest high-speed ramming trucks.',
    },
    {
      question: 'Do Neptune shallow-mount Road Blockers require deep roadway excavation?',
      answer:
        'No. Shallow-mount HVM road blockers are engineered specifically for bridges, basement ramps, and sites with underground utilities, requiring minimal excavation depth (around 300–400 mm) while delivering full impact protection.',
    },
    {
      question: 'How fast can hydraulic Road Blockers deploy during an emergency threat?',
      answer:
        'Normal operating cycles run in 3 to 5 seconds, and Emergency Fast Operation (EFO) accumulators enable rapid upward deployment in roughly 1.0 to 1.5 seconds when an emergency lockdown button is pressed.',
    },
    {
      question: 'What axle load can Neptune Tyre Killers and Road Blockers support when lowered?',
      answer:
        'When lowered flush to the road surface, our heavy-duty structural steel frames support heavy commercial axle loads (typically 20 to 40+ tonnes), making them safe for continuous freight trucks and fire engines.',
    },
    {
      question: 'Can HVM equipment interlock with boom barriers and traffic lights?',
      answer:
        'Yes. Road blockers and tyre killers routinely operate in synchronized sally-port or lane-sequenced interlocks alongside boom barriers, inductive safety loops, and red/green LED traffic signals.',
    },
  ],

  'parking-management-solutions': [
    {
      question: 'What hardware and software components make up Neptune Parking Management Solutions?',
      answer:
        'A complete PMS lane includes high-speed boom barriers, entry/exit ticket or smart-card dispensers, ANPR license plate cameras, overhead FASTag RFID readers, unattended Automatic Pay Stations (APS), POS cashier terminals, and centralized cloud revenue management software.',
    },
    {
      question: 'Does Neptune PMS support NPCI-certified FASTag and dynamic UPI cashless payments?',
      answer:
        'Yes. Vehicles equipped with FASTag pass seamlessly through entry and exit with automated wallet deduction, while non-FASTag visitors can pay via dynamic UPI QR codes, debit/credit cards, or POS counters with GST-compliant digital receipts.',
    },
    {
      question: 'How does ticketless ANPR (Automatic Number Plate Recognition) work?',
      answer:
        'High-definition IR-illuminated ANPR cameras capture and recognize vehicle registration plates in under 500 ms—even at night or in rain—linking entry timestamp, vehicle photo, and tariff automatically without paper tickets.',
    },
    {
      question: 'Can the system handle mixed monthly season-pass holders and hourly visitors?',
      answer:
        'Yes. The software manages role-based tenant quotas, corporate employee passes, VIP whitelists, validation discounts (e.g., mall/hospital shopper vouchers), and dynamic hourly/slab tariffs simultaneously.',
    },
    {
      question: 'What happens if internet connectivity to the cloud server drops temporarily?',
      answer:
        'Lane controllers and local facility servers cache whitelists and store transaction logs offline so barriers and payment stations keep running uninterrupted, automatically syncing records once connectivity resumes.',
    },
    {
      question: 'What audit and anti-pilferage reports are available to parking operators?',
      answer:
        'Operators get real-time occupancy dashboards, shift-wise cash/UPI/FASTag reconciliation, barrier manual-override alerts, entry/exit vehicle image comparisons, and automated revenue audit logs.',
    },
  ],

  'parking-guidance-solutions': [
    {
      question: 'How does the Neptune Parking Guidance System (PGS) detect occupied vs. vacant bays?',
      answer:
        'Overhead ultrasonic sensors mounted above each parking bay (or multi-bay AI camera sensors) measure vehicle presence accurately in real time and communicate bay status over RS-485/network buses to the central controller.',
    },
    {
      question: 'What do the overhead LED bay indicator colors represent?',
      answer:
        'Each bay features a bright dual/multi-color LED indicator—typically Green for vacant bays, Red for occupied bays, and optional Blue or Yellow for EV charging, VIP, or accessible PRM reserved bays.',
    },
    {
      question: 'How do dynamic LED wayfinding displays guide drivers inside multi-level car parks?',
      answer:
        'High-luminance directional LED zone displays at aisle intersections and level ramps show exact real-time vacant slot counts and directional arrows, cutting search time and indoor ramp congestion.',
    },
    {
      question: 'Can camera-based parking guidance also provide "Find My Car" kiosk lookup?',
      answer:
        'Yes. Camera-based PGS captures the license plate at the individual bay, enabling shoppers or travelers to enter their registration number at lobby kiosks or mobile apps to see their exact level, zone, and walking route.',
    },
    {
      question: 'Does Parking Guidance integrate with Neptune Parking Management (PMS) software?',
      answer:
        'Yes. Bay occupancy data feeds directly into the unified PMS dashboard, updating main entrance "Spaces Available" boards and providing space-utilization analytics by floor and time of day.',
    },
    {
      question: 'What installation environment is best suited for ultrasonic vs. camera PGS?',
      answer:
        'Ultrasonic PGS excels in covered multi-level basements and mall decks with quick ceiling conduit installation, while AI camera-based guidance adds bay-level license plate video surveillance and Find-My-Car capability.',
    },
  ],

  'parking-counting-solutions': [
    {
      question: 'How does the Parking Information / Counting System track available spaces without per-bay sensors?',
      answer:
        'Zone-level and floor-level counting utilizes bidirectional inductive ground loops, infrared beams, or laser/radar vehicle detectors at entry/exit ramps to increment and decrement live occupancy counts accurately.',
    },
    {
      question: 'Where are Parking Counting LED displays mounted?',
      answer:
        'Weatherproof IP65 high-brightness outdoor and indoor LED matrix boards (displaying numbers, "OPEN / FULL" status, and directional arrows) are mounted at main facility entrances, basement ramps, and deck splits.',
    },
    {
      question: 'How accurate is bidirectional ramp counting when vehicles reverse or tailgate?',
      answer:
        'Dual-channel directional inductive loop sequencing (Loop A followed by Loop B) verifies direction of travel accurately and ignores pedestrians, carts, or aborted half-entries.',
    },
    {
      question: 'Can facility managers manually calibrate or adjust counts from software?',
      answer:
        'Yes. Operators can reset, offset, or schedule automatic overnight count resets via the central management console or dedicated local RS-485/TCP-IP controller.',
    },
    {
      question: 'Is Parking Counting System a cost-effective alternative to full per-bay guidance?',
      answer:
        'Yes. For open-air surface lots, corporate campuses, residential complexes, and budget-conscious multi-level decks, zone counting provides instant space availability signage at a fraction of per-bay cabling cost.',
    },
    {
      question: 'Can counting displays connect to existing boom barriers or third-party BMS?',
      answer:
        'Yes. Controllers support dry-contact barrier interlocks (automatically holding entry barriers when a zone reaches "FULL") and standard Modbus/TCP-IP protocols for BMS integration.',
    },
  ],

  'safety-devices': [
    {
      question: 'Why are infrared safety photocells mandatory on automated gates and boom barriers?',
      answer:
        'Modulated infrared safety photocells create an invisible protective beam across the gate opening; if a vehicle, cyclist, or pedestrian interrupts the beam while closing, the operator halts or reverses immediately to prevent collisions.',
    },
    {
      question: 'How do Neptune modulated photocells avoid false triggers from bright sunlight or car headlights?',
      answer:
        'Our photocells use synchronized, narrow-angle modulated infrared frequencies with optical filter lenses so direct sunlight, vehicle headlamps, rain, and fog do not cause false obstructions.',
    },
    {
      question: 'What is the function of an inductive ground loop detector?',
      answer:
        'Connected to an insulated wire loop embedded under the driveway asphalt or pavers, the loop detector senses metallic vehicle mass accurately—holding boom barriers open until a vehicle clears or triggering automatic entry/exit.',
    },
    {
      question: 'Are dual-channel loop detectors available for directional or entry/exit logic?',
      answer:
        'Yes. Single-channel detectors manage presence/safety per lane, while dual-channel detectors handle presence + safety or directional A-to-B vehicle counting in one compact DIN-rail module.',
    },
    {
      question: 'Do Neptune safety photocells support battery-powered wireless transmitters for moving gate leaves?',
      answer:
        'Yes. Where trenching across a driveway or wiring a moving gate edge is difficult, wireless/reflector-based or rotating-optics photocells simplify installation while maintaining EN safety compliance.',
    },
    {
      question: 'Are Neptune Safety Devices compatible with non-Neptune / third-party gate and barrier brands?',
      answer:
        'Yes. Standard 12V/24V AC/DC power inputs and dry-contact NO/NC relay outputs allow universal compatibility with FAAC and nearly all third-party gate motors and barriers.',
    },
  ],

  'simple-pulse-generators': [
    {
      question: 'What are Simple Pulse Generators used for in access automation?',
      answer:
        'Simple pulse generators—such as industrial key switches, vandal-resistant push-button stations, and emergency stop buttons—provide clean, reliable wired trigger pulses for guard booths, operator consoles, and manual gate control.',
    },
    {
      question: 'Can key switches be installed outdoors on exposed gate pillars?',
      answer:
        'Yes. Neptune outdoor key switches feature heavy-duty die-cast aluminum or stainless steel weatherproof IP54/IP55 enclosures with Euro-profile security cylinders to prevent tampering.',
    },
    {
      question: 'What button configurations are available for guard-booth control desks?',
      answer:
        'Guard consoles are available in single-action Open, Open-Stop-Close three-button stations, interlocked multi-lane desks, and latching mushroom Emergency Stop stations.',
    },
    {
      question: 'How do key switches prevent unauthorized people from opening an automated gate?',
      answer:
        'Spring-return key switches require a physical security key to turn the microswitch and generate the open/close pulse, ensuring only keyholders can operate the override.',
    },
    {
      question: 'Can push-button stations trigger multiple barriers or gates?',
      answer:
        'Yes. Multi-button guard consoles can be wired independently to entry barriers, exit barriers, road blockers, or emergency all-open fire overrides.',
    },
    {
      question: 'Are simple pulse generators compatible with all Neptune and FAAC control boards?',
      answer:
        'Yes. Passive dry-contact NO/NC microswitches work universally across every Neptune, FAAC, and standard industrial automation control panel.',
    },
  ],

  'electronic-pulse-generators': [
    {
      question: 'What types of Electronic Pulse Generators does Neptune offer?',
      answer:
        'This category covers RF rolling-code remote transmitters and plug-in radio receivers, encrypted keypad access controllers, magnetic/proximity card selectors, and smart electronic triggering modules.',
    },
    {
      question: 'How do rolling-code (hopping-code) RF remotes prevent signal cloning?',
      answer:
        'Each press of a rolling-code transmitter sends a brand-new encrypted code generated from a synchronized algorithm (operating on 433.92 MHz or 868 MHz), rendering RF replay and code-grabbing attacks useless.',
    },
    {
      question: 'What wireless operating range do Neptune RF remotes achieve?',
      answer:
        'In open line-of-sight conditions, our transmitters reliably trigger barriers and gate operators from 30 to 80 meters—expandable even further with external tuned roof/pole whip antennas.',
    },
    {
      question: 'Can one multi-channel remote operate multiple gates or barriers?',
      answer:
        'Yes. 2-channel and 4-channel transmitters allow a single handheld fob to control separate entry/exit gates, garage doors, or perimeter lighting independently.',
    },
    {
      question: 'Do electronic keypads and selectors support outdoor weather resistance?',
      answer:
        'Yes. Backlit stainless steel and vandal-resistant metal keypads feature IP54/IP65 sealing for reliable night-time and outdoor gate-pillar operation.',
    },
    {
      question: 'How many remote transmitters or user PINs can a receiver store?',
      answer:
        'Depending on the receiver module and memory card, receivers store from 250 up to 1,000+ unique transmitter IDs or keypad codes with easy add/delete management.',
    },
  ],

  'electric-gate-locks': [
    {
      question: 'When is an Electric Gate Lock required on an automated swing or sliding gate?',
      answer:
        'An electric lock is strongly recommended for swing gates wider than 2.5 to 3 meters per leaf, solid-clad gates exposed to heavy wind loads, or high-security entrances needing reinforced mechanical resistance against forced entry.',
    },
    {
      question: 'What holding force do Neptune Electric Gate Locks provide?',
      answer:
        'Our electromagnetic shear/holding locks and heavy-duty electromechanical solenoid floor/drop locks deliver holding forces up to 500–600 kg (1,200 lbs), eliminating gate rattle and forced prying.',
    },
    {
      question: 'How does the electric lock synchronize automatically with the gate motor?',
      answer:
        'Neptune gate control boards output a pre-opening lock-release pulse (12V/24V DC or AC) a fraction of a second before the motor starts moving, and automatically re-engage the lock once the gate reaches the closed limit.',
    },
    {
      question: 'Are electric gate locks safe during a power failure?',
      answer:
        'Electromechanical floor locks include a keyed cylinder manual release so the gate can be unlocked with a physical key, while fail-safe electromagnetic locks release cleanly on power cut or backup battery control.',
    },
    {
      question: 'Are Neptune Electric Gate Locks weatherproof for outdoor gate frames?',
      answer:
        'Yes. Corrosion-resistant galvanized/stainless steel housings and epoxy-sealed coils with IP65 weather protection withstand rain, dust, and coastal humidity.',
    },
    {
      question: 'Can electric locks be mounted horizontally or vertically on different gate profiles?',
      answer:
        'Yes. Universal floor-strike and pillar-mounted brackets allow horizontal or vertical mounting on tubular steel, wrought iron, or solid metal gate leaves.',
    },
  ],

  'signal-and-flashing-lights': [
    {
      question: 'What is the difference between Flashing Lights and Traffic Signal Lights in access automation?',
      answer:
        'Flashing amber warning beacons alert drivers and pedestrians whenever an automated gate, bollard, or barrier is in motion, whereas Red/Green LED Traffic Signal Lights actively regulate single-lane two-way ramps, toll lanes, and boom barrier stop/go status.',
    },
    {
      question: 'Are Neptune LED Traffic Signal Lights clearly visible in bright Indian daylight?',
      answer:
        'Yes. High-intensity 100 mm and 200 mm LED arrays housed inside deep polycarbonate sun hoods provide crisp, unmistakable red/green visibility even under harsh midday sun.',
    },
    {
      question: 'Do flashing lights include built-in antennas to boost RF remote range?',
      answer:
        'Selected Neptune flashing beacon models integrate a tuned 433.92 MHz / 868 MHz receiving antenna inside the weatherproof dome, saving wiring and extending remote control range cleanly.',
    },
    {
      question: 'What input voltages and weather protection ratings do these signal lights support?',
      answer:
        'Models are available in universal 12V/24V DC, 110V, and 230V AC power options with IP65/IP66 UV-stabilized polycarbonate housings built for continuous outdoor duty.',
    },
    {
      question: 'How do Traffic Signal Lights synchronize with boom barriers or basement parking ramps?',
      answer:
        'Barrier control boards and parking lane PLC controllers switch the Red/Green signal heads automatically—turning Green only when the boom arm or rising bollard reaches the fully open safe position.',
    },
    {
      question: 'What is the typical lifespan of Neptune LED signal lamps compared to incandescent bulbs?',
      answer:
        'Solid-state industrial LED arrays deliver over 50,000+ hours of maintenance-free illumination with low power draw and zero filament burnouts from gate vibration.',
    },
  ],

  // ---------------------------------------------------------------------------
  // PARENT CATEGORIES / DIVISIONS
  // ---------------------------------------------------------------------------
  'pedestrian-entrance-control': [
    {
      question: 'Which types of pedestrian gates are included in Neptune Pedestrian Entrance Control?',
      answer:
        'Our Pedestrian Gates division spans five specialized product lines: Tripod Turnstiles, High-Speed Flap Barriers, Architectural Swing Barriers (Optical Speed Gates), Anti-Climb Full Height Turnstiles, and Motorized ADA/VIP P Gates.',
    },
    {
      question: 'How fast can Neptune pedestrian gates clear peak office or metro rush hours?',
      answer:
        'Depending on the model, flap barriers and swing speed gates process 35 to 50 passages per minute with 0.25-second brushless servo opening, while tripod turnstiles reliably process 25 to 35 passages per minute.',
    },
    {
      question: 'How do Neptune pedestrian gates prevent tailgating and unauthorized entry?',
      answer:
        'Optical speed gates and flap barriers deploy multi-zone infrared sensor curtains (up to 24 pairs) that detect close-following tailgaters or reverse passage, while full-height turnstiles enforce physical single-person compartment indexing.',
    },
    {
      question: 'Can all pedestrian gates integrate with biometric facial recognition, QR passes, and HRMS?',
      answer:
        'Yes. Every Neptune pedestrian gate supports standard Wiegand, RS-485, and TCP/IP interfaces to connect seamlessly with 3D facial terminals, fingerprint scanners, MIFARE/DESFire smart cards, visitor QR codes, and enterprise HRMS/attendance systems.',
    },
    {
      question: 'Are ADA / wheelchair-accessible lanes supported alongside standard turnstile lanes?',
      answer:
        'Yes. You can deploy wide-aisle (900–1,000 mm) flap or swing barriers or add a dedicated motorized P Gate right alongside tripod turnstiles to guarantee barrier-free accessibility.',
    },
    {
      question: 'What happens to pedestrian gates during a building fire alarm or power failure?',
      answer:
        'All Neptune pedestrian gates feature fail-safe emergency egress—tripod arms drop automatically and flap/swing wings retract or swing open via fire-alarm dry contacts and backup power so evacuation routes stay 100% clear.',
    },
  ],

  'swing-motor': [
    {
      question: 'Should I choose an Electromechanical or Hydraulic Swing Motor for my gate?',
      answer:
        'Choose Electromechanical Swing Motors for residential villas and light-to-medium commercial leaf gates up to 5 m, and choose Hydraulic Swing Motors for heavy solid gates (up to 7 m per leaf), high wind zones, or continuous 24/7 commercial and industrial duty.',
    },
    {
      question: 'Do you offer invisible underground swing motors that keep gate aesthetics untouched?',
      answer:
        'Yes. Our IP67 sealed underground electromechanical and hydraulic swing operators install flush beneath the gate hinge pivot inside corrosion-resistant foundation boxes, leaving no visible motor arms on heritage or designer gates.',
    },
    {
      question: 'What safety mechanisms prevent swing gates from damaging cars or injuring people?',
      answer:
        'Intelligent anti-crush torque encoders (electromechanical) and twin hydraulic bypass valves (hydraulic) combine with external infrared safety photocell beams to halt or reverse the gate instantly on obstruction.',
    },
    {
      question: 'Can swing motors work with single-leaf as well as double-leaf gates?',
      answer:
        'Yes. Control panels support both single-leaf operation (including partial pedestrian-opening modes) and synchronized master-slave double-leaf operation with programmable leaf-overlap delay.',
    },
    {
      question: 'How do swing motors operate during a power failure?',
      answer:
        '24V DC models accept automatic battery backup kits inside the control cabinet, and every electromechanical and hydraulic actuator includes a dedicated mechanical key release for effortless manual opening.',
    },
    {
      question: 'Do large swing gates require an additional electric lock?',
      answer:
        'For gate leaves wider than 2.5–3.0 meters or solid-sheet gates exposed to strong winds, pairing your swing motor with a Neptune electric floor or magnetic lock provides maximum rigidity when closed.',
    },
  ],

  'gate-motors': [
    {
      question: 'What types of automated gate operators are covered under Neptune Gate Motors?',
      answer:
        'Neptune Gate Motors comprises heavy-duty Sliding Motors (for wheeled and cantilever sliding gates from 400 kg to 4,000 kg) and Swing Motors (articulated, linear, underground electromechanical, and heavy-thrust hydraulic operators up to 7 m per leaf).',
    },
    {
      question: 'How do I select the right motor capacity for my sliding or swing gate?',
      answer:
        'Selection depends on total gate weight, leaf width, wind resistance (open grille vs. solid sheet), daily cycles per hour, and track friction. Our engineers size motors with a safety torque margin for smooth 24/7 operation.',
    },
    {
      question: 'What environmental protection ratings do Neptune Gate Motors carry?',
      answer:
        'Depending on the series, above-ground sliding and swing motors feature IP44 to IP55 weatherproof housings, while invisible underground swing operators carry IP67 waterproof protection.',
    },
    {
      question: 'Can Neptune Gate Motors connect to UHF RFID, ANPR cameras, and intercom systems?',
      answer:
        'Yes. All control boards accept dry-contact and access-control triggers from rolling-code remotes, long-range UHF windshield readers, FASTag/ANPR lanes, video door phones, and inductive exit loops.',
    },
    {
      question: 'Do Neptune Gate Motors include anti-crush obstacle sensing and soft-stop control?',
      answer:
        'Yes. Microprocessor control boards regulate soft-start/soft-stop deceleration and pair encoder/hydraulic force sensing with external safety photocells for full anti-crush protection.',
    },
    {
      question: 'What maintenance and spare parts support does Neptune provide across India?',
      answer:
        'All motors are backed by factory warranty, comprehensive AMC options, and genuine OEM spare parts stocked across Neptune’s nationwide service network in 25+ Indian hubs.',
    },
  ],

  'access-automation': [
    {
      question: 'What product lines make up Neptune Access Automation Systems?',
      answer:
        'Our Access Automation division encompasses Automatic Boom Barriers, Heavy-Duty Strong Arm Barriers, Sliding & Swing Gate Motors, and Long-Range UHF RFID Vehicle Identification Readers for turnkey vehicular entrance control.',
    },
    {
      question: 'Are Neptune Access Automation products built for continuous 24/7 commercial and toll use?',
      answer:
        'Yes. Brushless DC (BLDC) barriers and oil-bath gearmotors are engineered for 100% continuous duty cycles, high Indian ambient temperatures, and multi-million-cycle longevity without thermal cutouts.',
    },
    {
      question: 'Can boom barriers, gate motors, and UHF RFID readers work together as one unified lane?',
      answer:
        'Yes. Every Neptune device shares standardized dry-contact, RS-485, Wiegand, and TCP/IP interfaces so UHF readers, ANPR cameras, loop detectors, traffic lights, and barriers operate in synchronized sequence.',
    },
    {
      question: 'How do Access Automation systems protect vehicles and pedestrians at busy gates?',
      answer:
        'Every installation layers inductive ground loop detection, modulated infrared safety photocells, electronic torque auto-reverse, and LED warning beacons to eliminate accidental gate or boom impacts.',
    },
    {
      question: 'Does Neptune handle complete turnkey civil work, cabling, and commissioning?',
      answer:
        'Yes. Beyond manufacturing and supplying the hardware, Neptune’s engineering teams provide site surveys, civil foundation drawings, turnkey installation, software integration, and SLA-backed AMC support.',
    },
    {
      question: 'What industries commonly deploy Neptune Access Automation Systems?',
      answer:
        'NHAI toll plazas, IT tech parks, airports, manufacturing plants, logistics warehouses, residential townships, hospitals, and government compounds across India.',
    },
  ],

  'access-control': [
    {
      question: 'What pedestrian and vehicular systems are covered under Neptune Access Control?',
      answer:
        'Neptune Access Control integrates Long-Range UHF RFID vehicle readers, 125 kHz / 13.56 MHz contactless Smart Card Proximity Readers, full Pedestrian Gates (speed gates, flap barriers, tripods, full-height turnstiles), and Hostile Vehicle Mitigation hardware.',
    },
    {
      question: 'Which card, biometric, and mobile credential standards are supported?',
      answer:
        'Our systems support EM proximity, MIFARE Classic & DESFire EV1/EV2, NFC/BLE smartphone credentials, dynamic QR codes, 3D facial recognition, palm vein, fingerprint biometrics, and encrypted UHF RFID tags.',
    },
    {
      question: 'Can Neptune Access Control integrate with existing enterprise BMS, HRMS, or ERP platforms?',
      answer:
        'Yes. Open-architecture controllers supporting REST APIs, OSDP v2, Wiegand 26/34, RS-485, and TCP/IP connect smoothly with corporate Active Directory, SAP/Oracle HRMS, visitor portals, and third-party security platforms.',
    },
    {
      question: 'How do Neptune systems prevent tailgating and passback abuse?',
      answer:
        'Multi-beam infrared sensor curtains inside pedestrian speed gates detect tailgating immediately, while software anti-passback rules and full-height turnstile/sally-port interlocks prevent credential sharing.',
    },
    {
      question: 'Are emergency fire-alarm overrides standard across Neptune Access Control gates?',
      answer:
        'Yes. Fire Alarm Control Panel (FACP) dry-contact inputs automatically drop tripod arms, retract flap/swing wings, and unlock fail-safe perimeters for code-compliant life safety.',
    },
    {
      question: 'Can multiple campuses or sites be managed from one central security console?',
      answer:
        'Yes. Networked IP controllers enable centralized user provisioning, instant badge revocation, real-time door/turnstile status monitoring, and consolidated audit logs across distributed locations.',
    },
  ],

  'parking-management-systems': [
    {
      question: 'What end-to-end solutions are included in Neptune Parking Management Systems?',
      answer:
        'Neptune delivers complete smart parking ecosystems combining automated entry/exit PMS lanes (boom barriers, dispensers, ANPR, FASTag, POS/APS payment kiosks), Ultrasonic/Camera Parking Guidance Systems (PGS), and Zone Parking Counting Displays.',
    },
    {
      question: 'How does FASTag + UPI + ANPR integration eliminate entry/exit queues?',
      answer:
        'NPCI-certified FASTag readers and AI ANPR cameras validate vehicles in under 3 seconds for ticketless drive-through entry, while dynamic UPI QR codes and unattended Pay Stations accelerate cashless visitor exits.',
    },
    {
      question: 'How does Parking Guidance help drivers in large Multi-Level Car Parks (MLCP)?',
      answer:
        'Overhead ultrasonic or camera bay sensors illuminate green/red LED slot indicators and update real-time directional LED displays at ramp splits, cutting cruising time and indoor exhaust.',
    },
    {
      question: 'Can operators prevent revenue leakage and monitor multi-site parking centrally?',
      answer:
        'Yes. Centralized cloud software enforces automated tariff calculation, links entry/exit ANPR snapshots to every payment, flags manual barrier overrides, and generates real-time GST/audit reports.',
    },
    {
      question: 'Do Neptune parking lanes continue working if the internet goes down?',
      answer:
        'Yes. Local lane servers and embedded controllers maintain full offline transaction queuing, whitelist validation, and barrier operation, syncing automatically once network connectivity returns.',
    },
    {
      question: 'Which venues typically deploy Neptune Smart Parking Management Systems?',
      answer:
        'Shopping malls, international airports, metro and railway hubs, corporate IT parks, multi-specialty hospitals, commercial towers, and municipal smart-city parking projects.',
    },
  ],

  accessories: [
    {
      question: 'Which automation accessories does Neptune Automatic manufacture and supply?',
      answer:
        'Our Accessories division covers Safety Devices (infrared photocells and inductive ground loop detectors), Simple Pulse Generators (key switches & push-button consoles), Electronic Pulse Generators (rolling-code remotes & keypads), Electric Gate Locks, and LED Traffic Signal & Flashing Lights.',
    },
    {
      question: 'Are Neptune accessories compatible with FAAC and third-party automation equipment?',
      answer:
        'Yes. Every accessory uses standardized 12V/24V/230V power ratings and dry-contact NO/NC relay outputs, guaranteeing seamless compatibility with both Neptune/FAAC gear and third-party barriers or gate motors.',
    },
    {
      question: 'Which safety accessories are essential for every automatic barrier or gate installation?',
      answer:
        'We strongly recommend pairing every barrier or gate with modulated infrared safety photocells, inductive ground loop detectors (for vehicular lanes), and a flashing LED warning beacon to prevent vehicle or pedestrian collisions.',
    },
    {
      question: 'Do Neptune outdoor accessories withstand Indian monsoons and extreme heat?',
      answer:
        'Yes. Outdoor photocells, key switches, keypad selectors, gate locks, and LED traffic signals feature UV-stabilized enclosures and IP54 to IP66 weatherproof sealing.',
    },
    {
      question: 'How do Electric Gate Locks improve security on automated swing gates?',
      answer:
        'Electromagnetic and electromechanical floor locks add up to 600 kg of holding force to prevent wide or solid-clad gates from rattling in high winds or being forced open manually.',
    },
    {
      question: 'Can I order replacement remotes, photocells, or loop detectors directly from Neptune?',
      answer:
        'Yes. Genuine Neptune OEM accessories and spare components are stocked across our nationwide service hubs for fast dispatch and technician installation.',
    },
  ],
};

function buildFallbackFaqs(categoryName: string): CategoryFaqItem[] {
  return [
    {
      question: `What applications are Neptune ${categoryName} systems engineered for?`,
      answer: `Neptune ${categoryName} solutions are built for commercial campuses, industrial facilities, residential townships, transit hubs, and critical infrastructure requiring reliable 24/7 access automation.`,
    },
    {
      question: `Can ${categoryName} integrate with FASTag, RFID, ANPR, or biometric access control?`,
      answer: `Yes. Neptune ${categoryName} hardware supports industry-standard dry-contact, RS-485, Wiegand, and TCP/IP interfaces for seamless integration with RFID, ANPR, biometric, and building management platforms.`,
    },
    {
      question: `Are ${categoryName} models weatherproof for outdoor Indian environments?`,
      answer: `Yes. Enclosures are engineered with corrosion-resistant treatments and IP-rated weather protection to withstand monsoon rain, dust, and extreme ambient temperatures.`,
    },
    {
      question: `What safety features are included in Neptune ${categoryName} installations?`,
      answer: `Systems incorporate multi-layer protection such as infrared safety sensors, inductive loops, emergency manual overrides, and fail-safe fire-alarm interlocks depending on product class.`,
    },
    {
      question: `Does Neptune provide installation, civil guidance, and site commissioning for ${categoryName}?`,
      answer: `Yes. Our pan-India engineering teams supply civil foundation drawings, turnkey mechanical/electrical installation, and full system commissioning across major industrial hubs.`,
    },
    {
      question: `What warranty and Annual Maintenance Contract (AMC) support is available?`,
      answer: `All Neptune equipment includes manufacturer warranty backed by nationwide factory-trained technicians, genuine OEM spares, and SLA-driven AMC packages.`,
    },
  ];
}

export function getCategoryFaqs(slug: string, fallbackName?: string): CategoryFaqItem[] {
  const canonical = resolveCanonicalCategorySlug(slug);
  const parentCanonical = PARENT_ALIAS_MAP[canonical] || canonical;
  const matched =
    CATEGORY_FAQS[slug] ||
    CATEGORY_FAQS[canonical] ||
    CATEGORY_FAQS[parentCanonical];
  if (matched && matched.length > 0) {
    return matched;
  }
  return buildFallbackFaqs(fallbackName || 'Access Automation');
}
