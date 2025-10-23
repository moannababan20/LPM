// Main JavaScript for LPM UHNP Website
// Handles animations, interactions, and dynamic content

class LPMWebsite {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initAnimations();
        this.initParticles();
        this.initCharts();
        this.initScrollReveal();
        this.initStatsCounter();
        this.loadNews();
    }

    setupEventListeners() {
        // Mobile menu toggle
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const mobileMenu = document.getElementById('mobile-menu');
        
        if (mobileMenuBtn && mobileMenu) {
            mobileMenuBtn.addEventListener('click', () => {
                mobileMenu.classList.toggle('active');
            });
        }

        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (mobileMenu && !mobileMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                mobileMenu.classList.remove('active');
            }
        });

        // Smooth scrolling for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Navigation active state
        window.addEventListener('scroll', () => {
            this.updateActiveNavigation();
        });
    }

    initAnimations() {
        // Typed.js for hero section
        if (document.getElementById('typed-text')) {
            new Typed('#typed-text', {
                strings: [
                    'Mewujudkan Pendidikan Berkualitas',
                    'Menjamin Standar Akademik Unggul',
                    'Mendorong Inovasi dan Ekselensi',
                    'Membangun Sistem Mutu Terintegrasi'
                ],
                typeSpeed: 50,
                backSpeed: 30,
                backDelay: 2000,
                loop: true,
                showCursor: true,
                cursorChar: '|'
            });
        }

        // Animate navigation on scroll
        let lastScrollTop = 0;
        window.addEventListener('scroll', () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const nav = document.querySelector('nav');
            
            if (scrollTop > lastScrollTop && scrollTop > 100) {
                nav.style.transform = 'translateY(-100%)';
            } else {
                nav.style.transform = 'translateY(0)';
            }
            lastScrollTop = scrollTop;
        });
    }

    initParticles() {
        // p5.js particles system
        const canvas = document.getElementById('particles-canvas');
        if (!canvas) return;

        let particles = [];
        let particleCount = 50;

        const sketch = (p) => {
            p.setup = () => {
                p.createCanvas(canvas.offsetWidth, canvas.offsetHeight);
                
                // Create particles
                for (let i = 0; i < particleCount; i++) {
                    particles.push({
                        x: p.random(p.width),
                        y: p.random(p.height),
                        vx: p.random(-0.5, 0.5),
                        vy: p.random(-0.5, 0.5),
                        size: p.random(2, 6),
                        opacity: p.random(0.1, 0.3)
                    });
                }
            };

            p.draw = () => {
                p.clear();
                
                // Update and draw particles
                particles.forEach(particle => {
                    // Update position
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    
                    // Wrap around edges
                    if (particle.x < 0) particle.x = p.width;
                    if (particle.x > p.width) particle.x = 0;
                    if (particle.y < 0) particle.y = p.height;
                    if (particle.y > p.height) particle.y = 0;
                    
                    // Draw particle
                    p.fill(255, 255, 255, particle.opacity * 255);
                    p.noStroke();
                    p.ellipse(particle.x, particle.y, particle.size);
                });
                
                // Draw connections
                for (let i = 0; i < particles.length; i++) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const dist = p.dist(particles[i].x, particles[i].y, particles[j].x, particles[j].y);
                        if (dist < 100) {
                            const opacity = p.map(dist, 0, 100, 0.1, 0);
                            p.stroke(255, 255, 255, opacity * 255);
                            p.strokeWeight(1);
                            p.line(particles[i].x, particles[i].y, particles[j].x, particles[j].y);
                        }
                    }
                }
            };

            p.windowResized = () => {
                p.resizeCanvas(canvas.offsetWidth, canvas.offsetHeight);
            };
        };

        new p5(sketch, canvas);
    }

    initCharts() {
        // Satisfaction Chart
        const satisfactionChart = echarts.init(document.getElementById('satisfaction-chart'));
        if (satisfactionChart) {
            const satisfactionOption = {
                tooltip: {
                    trigger: 'axis',
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    borderColor: '#f59e0b',
                    textStyle: { color: '#fff' }
                },
                xAxis: {
                    type: 'category',
                    data: ['2021 Ganjil', '2021 Genap', '2022 Ganjil', '2022 Genap', '2023 Ganjil', '2023 Genap'],
                    axisLine: { lineStyle: { color: '#fff' } },
                    axisLabel: { color: '#fff' }
                },
                yAxis: {
                    type: 'value',
                    min: 0,
                    max: 100,
                    axisLine: { lineStyle: { color: '#fff' } },
                    axisLabel: { color: '#fff' },
                    splitLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } }
                },
                series: [{
                    data: [85, 87, 89, 91, 93, 95],
                    type: 'line',
                    smooth: true,
                    lineStyle: { color: '#f59e0b', width: 3 },
                    itemStyle: { color: '#f59e0b' },
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(245, 158, 11, 0.3)' },
                                { offset: 1, color: 'rgba(245, 158, 11, 0.1)' }
                            ]
                        }
                    }
                }]
            };
            satisfactionChart.setOption(satisfactionOption);
        }

        // Accreditation Chart
        const accreditationChart = echarts.init(document.getElementById('accreditation-chart'));
        if (accreditationChart) {
            const accreditationOption = {
                tooltip: {
                    trigger: 'item',
                    backgroundColor: 'rgba(0,0,0,0.8)',
                    borderColor: '#3b82f6',
                    textStyle: { color: '#fff' }
                },
                series: [{
                    type: 'pie',
                    radius: ['40%', '70%'],
                    data: [
                        { value: 15, name: 'A', itemStyle: { color: '#10b981' } },
                        { value: 8, name: 'B', itemStyle: { color: '#3b82f6' } },
                        { value: 3, name: 'C', itemStyle: { color: '#f59e0b' } },
                        { value: 2, name: 'Proses', itemStyle: { color: '#6b7280' } }
                    ],
                    label: {
                        color: '#fff',
                        fontSize: 14
                    },
                    labelLine: {
                        lineStyle: { color: '#fff' }
                    }
                }]
            };
            accreditationChart.setOption(accreditationOption);
        }

        // Resize charts on window resize
        window.addEventListener('resize', () => {
            if (satisfactionChart) satisfactionChart.resize();
            if (accreditationChart) accreditationChart.resize();
        });
    }

    initScrollReveal() {
        const revealElements = document.querySelectorAll('.reveal');
        
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });
    }

    initStatsCounter() {
        const stats = [
            { id: 'stat-programs', target: 28, suffix: '' },
            { id: 'stat-accredited', target: 26, suffix: '' },
            { id: 'stat-satisfaction', target: 95, suffix: '' },
            { id: 'stat-quality', target: 4.2, suffix: '' }
        ];

        const animateCounter = (element, target, suffix = '') => {
            let current = 0;
            const increment = target / 100;
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                element.textContent = Math.floor(current) + suffix;
            }, 20);
        };

        // Animate when stats section is visible
        const statsSection = document.querySelector('#stat-programs').closest('section');
        const statsObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    stats.forEach(stat => {
                        const element = document.getElementById(stat.id);
                        if (element && !element.classList.contains('animated')) {
                            element.classList.add('animated');
                            animateCounter(element, stat.target, stat.suffix);
                        }
                    });
                    
                    // Animate progress bar
                    setTimeout(() => {
                        const progressBar = document.getElementById('quality-progress');
                        if (progressBar) {
                            progressBar.style.width = '92%';
                        }
                    }, 1000);
                    
                    statsObserver.unobserve(entry.target);
                }
            });
        });

        if (statsSection) {
            statsObserver.observe(statsSection);
        }
    }

    updateActiveNavigation() {
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav-link');
        
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= (sectionTop - 200)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('text-primary');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('text-primary');
            }
        });
    }

    loadNews() {
        // Mock news data - in real implementation, this would fetch from API
        const newsData = [
            {
                title: 'Pelatihan Akreditasi Program Studi 2024',
                excerpt: 'LPM mengadakan pelatihan akreditasi bagi program studi yang akan melakukan penjaminan mutu...',
                date: '15 Juni 2024',
                category: 'pelatihan',
                image: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=250&fit=crop'
            },
            {
                title: 'Update Standar Mutu Pendidikan Tinggi',
                excerpt: 'Pembaruan standar mutu pendidikan tinggi versi 2024 telah resmi diterbitkan oleh BAN-PT...',
                date: '10 Juni 2024',
                category: 'pengumuman',
                image: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?w=400&h=250&fit=crop'
            },
            {
                title: 'Workshop Penyusunan Borang Akreditasi',
                excerpt: 'Workshop intensif untuk membantu tim penyusun borang akreditasi program studi...',
                date: '5 Juni 2024',
                category: 'workshop',
                image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&h=250&fit=crop'
            }
        ];

        const newsContainer = document.getElementById('news-container');
        if (!newsContainer) return;

        newsContainer.innerHTML = newsData.map(news => `
            <div class="card-hover bg-white/10 backdrop-blur-lg rounded-2xl overflow-hidden border border-white/20 reveal">
                <div class="aspect-video overflow-hidden">
                    <img src="${news.image}" alt="${news.title}" class="w-full h-full object-cover transition-transform duration-300 hover:scale-110">
                </div>
                <div class="p-6">
                    <div class="flex items-center justify-between mb-3">
                        <span class="bg-secondary/20 text-secondary px-3 py-1 rounded-full text-sm font-medium">
                            ${news.category}
                        </span>
                        <span class="text-white/60 text-sm">${news.date}</span>
                    </div>
                    <h3 class="font-display text-xl font-bold text-white mb-3">${news.title}</h3>
                    <p class="text-white/70 mb-4 leading-relaxed">${news.excerpt}</p>
                    <a href="#" class="text-secondary hover:text-secondary/80 font-semibold transition-colors">
                        Baca Selengkapnya →
                    </a>
                </div>
            </div>
        `).join('');
    }
}

// Initialize website when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LPMWebsite();
});

// Utility functions
const utils = {
    // Smooth scroll to element
    scrollTo: (element, offset = 0) => {
        const targetPosition = element.offsetTop - offset;
        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    },

    // Format date
    formatDate: (date) => {
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        return new Date(date).toLocaleDateString('id-ID', options);
    },

    // Debounce function
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Show notification
    showNotification: (message, type = 'info') => {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transition-all duration-300 ${
            type === 'success' ? 'bg-green-500' : 
            type === 'error' ? 'bg-red-500' : 
            'bg-blue-500'
        } text-white`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
};

// Export for use in other modules
window.LPMUtils = utils;