const fs = require('fs');
const path = require('path');

const tabsData = [
  {
    id: 'automation',
    label: 'Access Automation',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="matrix-tab-icon"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>',
    items: [
      {
        title: 'Gate Motors',
        desc: 'High-torque electromechanical and oil-bath gearboxes for industrial sliding, cantilever, and architectural swing gates.',
        imgSrc: 'assets/images/product-sliding-gate-operator.jpg',
        link: '/products/sliding-gate-operators'
      },
      {
        title: 'Boom Barrier',
        desc: 'High-speed, 100% continuous duty electromechanical barriers designed for toll plazas, tech parks, and commercial entrances.',
        imgSrc: 'assets/images/product-boom-barrier.png',
        link: '/products/automatic-boom-barrier'
      },
      {
        title: 'Strong Arm Barrier',
        desc: 'Rugged, reinforced arm barrier systems built for multi-lane industrial corridors and logistics freight gates.',
        imgSrc: 'assets/images/product-strong-arm-barrier.png',
        link: '/products/strong-arm-barrier'
      },
      {
        title: 'RFID + ANPR',
        desc: 'Integrated long-range UHF RFID vehicle readers and smart AI number plate recognition cameras for frictionless hands-free access.',
        imgSrc: 'assets/images/product-uhf-reader.jpg',
        link: '/products/uhf-reader-rfid-long-range'
      }
    ]
  },
  {
    id: 'pedestrian',
    label: 'Pedestrian Entrance Control',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="matrix-tab-icon"><circle cx="12" cy="5" r="2.5"></circle><path d="M7 21v-4l2-3 2 1.5V21"></path><path d="M17 21v-5l-2-2.5 1-4.5-3-2H10"></path><path d="M6 10l3 1"></path></svg>',
    items: [
      {
        title: 'Tripod Turnstiles',
        desc: 'Bi-directional electromechanical tripod turnstiles engineered for high-throughput passenger and employee access control.',
        imgSrc: 'assets/images/product-speed-gates.png',
        link: '/products/pedestrian-gates/tripod-turnstiles'
      },
      {
        title: 'Flap Barriers',
        desc: 'Retractable optical flap barriers with illuminated LED wings and precision anti-tailgating multi-sensor matrices.',
        imgSrc: 'assets/images/product-flap-barrier-nep9090.png',
        link: '/products/pedestrian-gates/flap-barrier'
      },
      {
        title: 'Swing Barrier',
        desc: 'Architectural motorized glass swing barriers offering wide-lane ADA compliance and whisper-quiet brushless drives.',
        imgSrc: 'assets/images/product-speed-gates.png',
        link: '/products/pedestrian-gates/pg-2048'
      },
      {
        title: 'Full Height Turnstile',
        desc: 'Heavy-duty 304/316 stainless steel full-height security turnstiles built to eliminate tailgating at critical perimeter gates.',
        imgSrc: 'assets/images/product-speed-gates.png',
        link: '/products/pedestrian-gates/full-height-turnstile'
      }
    ]
  },
  {
    id: 'hvm',
    label: 'Hostile Vehicle Mitigation',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="matrix-tab-icon"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
    items: [
      {
        title: 'Tyre Killer',
        desc: 'Heavy-duty electro-hydraulic spiked tyre deflators designed to disable unauthorized vehicles attempting forced entry.',
        imgSrc: 'assets/images/product-tyre-killer.png',
        link: '/products/vehicular-access-control-solution/tyre-killer'
      },
      {
        title: 'Axle Breaker',
        desc: 'Reinforced defense obstacles engineered to shatter heavy vehicular axles at military bases and government perimeters.',
        imgSrc: 'assets/images/product-road-blocker.png',
        link: '/products/vehicular-access-control/axle-breaker'
      },
      {
        title: 'Bollards',
        desc: 'Retractable crash-resistant hydraulic bollards tested and certified to stop hostile truck attacks at high-risk zones.',
        imgSrc: 'assets/images/product-automatic-bollard.png',
        link: '/products/automatic-bollards'
      },
      {
        title: 'Crash Barrier',
        desc: 'Certified high-impact crash-rated drop arm barrier systems designed to neutralize hostile trucks at access checkpoints.',
        imgSrc: 'assets/images/product-crash-drop-arm-barrier.png',
        link: '/products/crash-rated-barrier'
      },
      {
        title: 'Road Block',
        desc: 'Heavy-duty wedge road blockers with emergency fast operation (EFO) for anti-ram perimeter protection.',
        imgSrc: 'assets/images/product-road-blocker.png',
        link: '/products/vehicular-access-control/road-blocker'
      }
    ]
  },
  {
    id: 'parking',
    label: 'Parking Management Solution',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="matrix-tab-icon"><rect x="3" y="3" width="18" height="18" rx="4"></rect><path d="M9 17V7h4a3 3 0 0 1 0 6H9"></path></svg>',
    items: [
      {
        title: 'Parking Management System',
        desc: 'Complete contactless parking automation with ticket dispensing, automated pay stations, FASTag, and cloud revenue analytics.',
        imgSrc: 'assets/images/product-parking-management.png',
        link: '/products/parking-management-system'
      },
      {
        title: 'Parking Guidance System',
        desc: 'Real-time ultrasonic and camera-based bay detection with dynamic RGB occupancy indicators and digital wayfinding signs.',
        imgSrc: 'assets/images/product-camera-parking-guidance.png',
        link: '/products/parking-guidance-solutions'
      },
      {
        title: 'Parking Control System',
        desc: 'Lane-by-lane bidirectional vehicle counting displays, automated barrier interlocks, and master capacity controls.',
        imgSrc: 'assets/images/product-parking-counting-display.png',
        link: '/products/parking-counting-solutions'
      }
    ]
  }
];

let generatedHTML = '<!-- 4 Category Navigation Tabs (Pillars matching Menu) -->\n';
generatedHTML += '      <div class="matrix-tabs-wrapper scroll-reveal">\n';
generatedHTML += '        <div class="matrix-tabs" role="tablist" aria-label="Product Divisions">\n';

tabsData.forEach((tab, idx) => {
  const activeClass = idx === 0 ? ' active' : '';
  const selected = idx === 0 ? 'true' : 'false';
  generatedHTML += `          <button type="button" class="matrix-tab-btn${activeClass}" data-matrix-tab="${tab.id}" role="tab" aria-selected="${selected}" aria-controls="panel-${tab.id}">\n`;
  generatedHTML += `            ${tab.icon}\n`;
  generatedHTML += `            <span>${tab.label}</span>\n`;
  generatedHTML += `          </button>\n`;
});

generatedHTML += '        </div>\n';
generatedHTML += '      </div>\n\n';

tabsData.forEach((tab, idx) => {
  const activeClass = idx === 0 ? ' active' : '';
  generatedHTML += `      <!-- ==================================================================\n`;
  generatedHTML += `           PANEL ${idx + 1}: ${tab.label.toUpperCase()} (${tab.items.length} Subcategory Models)\n`;
  generatedHTML += `           ================================================================== -->\n`;
  generatedHTML += `      <div class="matrix-category-panel${activeClass}" id="panel-${tab.id}" role="tabpanel" aria-labelledby="tab-${tab.id}">\n`;
  generatedHTML += `        <!-- Carousel Track with 3D Animated Cards -->\n`;
  generatedHTML += `        <div class="matrix-carousel-container" style="padding: 3rem 3rem 3rem;">\n`;
  generatedHTML += `          <button type="button" class="matrix-carousel-arrow prev" aria-label="Previous products or category">\n`;
  generatedHTML += `            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>\n`;
  generatedHTML += `          </button>\n`;
  generatedHTML += `          <div class="matrix-carousel-track">\n`;

  tab.items.forEach((item, itemIdx) => {
    generatedHTML += `            <!-- ${itemIdx + 1}. ${item.title} -->\n`;
    generatedHTML += `            <div class="matrix-slide-item">\n`;
    generatedHTML += `              <article class="matrix-card-3d card-3d">\n`;
    generatedHTML += `                <div class="matrix-card-glare card-3d-glare"></div>\n`;
    generatedHTML += `                <div class="matrix-card-img-wrap">\n`;
    generatedHTML += `                  <img src="${item.imgSrc}" alt="${item.title}" loading="lazy">\n`;
    generatedHTML += `                </div>\n`;
    generatedHTML += `                <div class="matrix-card-body">\n`;
    generatedHTML += `                  <h4 class="matrix-card-title">${item.title}</h4>\n`;
    generatedHTML += `                  <p class="matrix-card-desc">${item.desc}</p>\n`;
    generatedHTML += `                  <div class="matrix-card-footer">\n`;
    generatedHTML += `                    <a href="${item.link}" class="matrix-card-link">\n`;
    generatedHTML += `                      <span>Explore</span>\n`;
    generatedHTML += `                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>\n`;
    generatedHTML += `                    </a>\n`;
    generatedHTML += `                    <button type="button" class="btn btn-outline" style="padding: 0.45rem 0.85rem; font-size: 0.8rem; border-radius: 6px;" data-open-quote data-product="${item.title}">Get Quote</button>\n`;
    generatedHTML += `                  </div>\n`;
    generatedHTML += `                </div>\n`;
    generatedHTML += `              </article>\n`;
    generatedHTML += `            </div>\n`;
  });

  generatedHTML += `          </div>\n`;
  generatedHTML += `          <button type="button" class="matrix-carousel-arrow next" aria-label="Next products or category">\n`;
  generatedHTML += `            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>\n`;
  generatedHTML += `          </button>\n`;
  generatedHTML += `        </div>\n`;
  generatedHTML += `      </div>\n\n`;
});

const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const startMarker = '<!-- 4 Category Navigation Tabs (Pillars matching Menu) -->';
const endMarker = '    </div>\n  </section>\n\n  <!-- ======================================================================\n       POWERnPARK';

const startIdx = html.indexOf(startMarker);
const endIdx = html.indexOf(endMarker, startIdx);

if (startIdx === -1 || endIdx === -1) {
  console.error('Markers not found! startIdx:', startIdx, 'endIdx:', endIdx);
  process.exit(1);
}

const newHtml = html.substring(0, startIdx) + generatedHTML.trimEnd() + '\n\n' + html.substring(endIdx);

fs.writeFileSync(htmlPath, newHtml, 'utf8');
console.log('Successfully updated index.html! New file length:', newHtml.length);
