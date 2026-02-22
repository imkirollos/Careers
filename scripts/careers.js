// ========== HEADER LOADER ==========
fetch('header.html')
    .then(response => response.text())
    .then(data => {
        document.getElementById('header-placeholder').innerHTML = data;
        const headerScript = document.querySelector('#header-placeholder script');
        if (headerScript) { eval(headerScript.innerHTML); }
    })
    .catch(error => console.error('Error loading header:', error));


document.addEventListener('DOMContentLoaded', () => {

    // ========== SCROLL ANIMATIONS ==========
    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px', threshold: 0.15 });

    document.querySelectorAll('.animate-item').forEach(el => observer.observe(el));


    // ========== HORIZONTAL SCROLL ==========
    const horizontalSections = document.querySelectorAll('.horizontal-scroll-section');
    const pinnedTexts = document.querySelectorAll('.pinned-text');
    const logoContainer = document.querySelector('.logo-container');
    const firstSectionLogo = document.querySelector('.first-section-logo');

    if (horizontalSections.length && pinnedTexts.length) {
        let ticking = false;

        const handleScroll = () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    horizontalSections.forEach((section, index) => {
                        const pinnedText = pinnedTexts[index];
                        if (!pinnedText) return;

                        const sectionRect = section.getBoundingClientRect();
                        const sectionHeight = section.offsetHeight;
                        const viewportHeight = window.innerHeight;

                        let scrollProgress = 0;
                        if (sectionRect.top <= 0 && sectionRect.bottom > viewportHeight) {
                            scrollProgress = Math.abs(sectionRect.top) / (sectionHeight - viewportHeight);
                        } else if (sectionRect.top > 0) {
                            scrollProgress = 0;
                        } else {
                            scrollProgress = 1;
                        }
                        scrollProgress = Math.max(0, Math.min(1, scrollProgress));

                        const textWidth = pinnedText.scrollWidth;
                        const viewportWidth = window.innerWidth;
                        const maxTranslate = textWidth + viewportWidth;
                        const translateX = viewportWidth - (scrollProgress * maxTranslate);
                        pinnedText.style.transform = `translateX(${translateX}px)`;

                        if (section.classList.contains('first-section') && firstSectionLogo) {
                            firstSectionLogo.classList.toggle('fade-out', scrollProgress > 0.05);
                        }
                        if (section.classList.contains('white-intro') && logoContainer) {
                            logoContainer.classList.toggle('visible', scrollProgress > 0.8 && scrollProgress < 0.95);
                        }
                    });
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
    }


    // ========== JOBS DATA ==========
    let allJobs = [];
    let locationData = {};
    let contractTypeData = {};
    let workScheduleData = {};

    const countryFilter = document.getElementById('countryFilter');
    const cityFilter = document.getElementById('cityFilter');
    const cityFilterContainer = document.getElementById('cityFilterContainer');
    const departmentFilter = document.getElementById('departmentFilter');
    const contractFilter = document.getElementById('contractFilter');
    const workScheduleFilter = document.getElementById('workScheduleFilter');
    const searchInput = document.getElementById('searchInput');

    async function initializeJobs() {
        try {
            const response = await fetch('jobs.json');
            allJobs = await response.json();
            processJobData();
            populateFilters();
            renderJobs(allJobs);
        } catch (error) {
            console.error('Error fetching jobs:', error);
        }
    }


    // ========== PROCESS DATA ==========
    function processJobData() {
        const departments = new Set();

        allJobs.forEach(job => {
            if (!locationData[job.country]) locationData[job.country] = { total: 0, cities: {} };
            locationData[job.country].total++;
            if (!locationData[job.country].cities[job.city]) locationData[job.country].cities[job.city] = 0;
            locationData[job.country].cities[job.city]++;
            departments.add(job.department);
            if (job.contractType && !contractTypeData[job.contractType]) contractTypeData[job.contractType] = 0;
            if (job.contractType) contractTypeData[job.contractType]++;
            if (job.workSchedule && !workScheduleData[job.workSchedule]) workScheduleData[job.workSchedule] = 0;
            if (job.workSchedule) workScheduleData[job.workSchedule]++;
        });

        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept;
            option.textContent = dept;
            departmentFilter.appendChild(option);
        });

        for (const type in contractTypeData) {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = `${type} (${contractTypeData[type]})`;
            contractFilter.appendChild(option);
        }

        for (const schedule in workScheduleData) {
            const option = document.createElement('option');
            option.value = schedule;
            option.textContent = `${schedule} (${workScheduleData[schedule]})`;
            workScheduleFilter.appendChild(option);
        }
    }


    // ========== FILTERS ==========
    function populateFilters() {
        countryFilter.innerHTML = '<option value="">Select Country</option>';
        for (const country in locationData) {
            const option = document.createElement('option');
            option.value = country;
            option.textContent = `${country} (${locationData[country].total})`;
            countryFilter.appendChild(option);
        }
    }

    function populateCities(selectedCountry) {
        cityFilter.innerHTML = '<option value="">All Cities</option>';
        if (selectedCountry && locationData[selectedCountry]) {
            const cities = locationData[selectedCountry].cities;
            for (const city in cities) {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = `${city} (${cities[city]})`;
                cityFilter.appendChild(option);
            }
            cityFilterContainer.style.display = 'flex';
        } else {
            cityFilterContainer.style.display = 'none';
        }
    }

    function filterJobs() {
        const searchTerm = searchInput.value.toLowerCase();
        const selectedCountry = countryFilter.value;
        const selectedCity = cityFilter.value;
        const selectedDept = departmentFilter.value;
        const selectedContract = contractFilter.value;
        const selectedWorkSchedule = workScheduleFilter.value;

        const filtered = allJobs.filter(job => {
            const matchesSearch = job.title.toLowerCase().includes(searchTerm) ||
                (job.about && job.about.toLowerCase().includes(searchTerm));
            const matchesDept = !selectedDept || job.department === selectedDept;
            const matchesContract = !selectedContract || job.contractType === selectedContract;
            const matchesWorkSchedule = !selectedWorkSchedule || job.workSchedule === selectedWorkSchedule;
            let matchesLocation = true;
            if (selectedCity) {
                matchesLocation = job.city === selectedCity;
            } else if (selectedCountry) {
                matchesLocation = job.country === selectedCountry;
            }
            return matchesSearch && matchesDept && matchesContract && matchesWorkSchedule && matchesLocation;
        });

        renderJobs(filtered);
    }


    // ========== RENDER JOBS ==========
    function renderJobs(jobList) {
        const jobsGrid = document.getElementById('jobsGrid');
        const noResults = document.getElementById('noResults');
        jobsGrid.innerHTML = '';

        if (jobList.length === 0) {
            noResults.style.display = 'block';
        } else {
            noResults.style.display = 'none';
            jobList.forEach((job) => {
                const jobCard = document.createElement('div');
                jobCard.className = 'job-card';
                jobCard.onclick = () => window.location.href = `job.html?id=${job.id}`;
                jobCard.innerHTML = `
                    <div class="job-card-content">
                        <div class="job-left">
                            <div class="published-date-card">Published on ${job.publicationDate}</div>
                            <h3 class="job-title">${job.title}</h3>
                            <div class="job-details">
                                <span>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M12 12C13.1046 12 14 11.1046 14 10C14 8.89543 13.1046 8 12 8C10.8954 8 10 8.89543 10 10C10 11.1046 10.8954 12 12 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    ${job.city}, ${job.country}
                                </span>
                                <span>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M12 8V12L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    ${job.workSchedule}
                                </span>
                                <span>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M16 4H8C5.79086 4 4 5.79086 4 8V16C4 18.2091 5.79086 20 8 20H16C18.2091 20 20 18.2091 20 16V8C20 5.79086 18.2091 4 16 4Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M10 8L16 8L16 10L10 10L10 8Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M8 12H16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M11 16H16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    ${job.contractType}
                                </span>
                                <span>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M16 21V19C16 17.9391 15.5786 16.9205 14.8284 16.1704C14.0783 15.4202 13.0609 15 12 15H5C3.93913 15 2.92172 15.4202 2.17157 16.1704C1.42143 16.9205 1 17.9391 1 19V21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M8.5 11C10.7091 11 12.5 9.20914 12.5 7C12.5 4.79086 10.7091 3 8.5 3C6.29086 3 4.5 4.79086 4.5 7C4.5 9.20914 6.29086 11 8.5 11Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M19 8H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M19 12H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M19 16H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                    ${job.department}
                                </span>
                            </div>
                        </div>
                        <div class="job-right">
                            <button class="apply-btn" onclick="event.stopPropagation(); window.location.href='job.html?id=${job.id}'">Apply</button>
                        </div>
                    </div>
                `;
                jobsGrid.appendChild(jobCard);
            });
        }
    }


    // ========== FILTER EVENTS ==========
    document.querySelectorAll('.filter-select').forEach(select => {
        const filterContainer = select.parentElement;
        select.addEventListener('focus', () => filterContainer.classList.add('open'));
        select.addEventListener('blur', () => filterContainer.classList.remove('open'));
        select.addEventListener('change', () => filterContainer.classList.remove('open'));
    });

    countryFilter.addEventListener('change', (e) => { populateCities(e.target.value); filterJobs(); });
    cityFilter.addEventListener('change', filterJobs);
    departmentFilter.addEventListener('change', filterJobs);
    contractFilter.addEventListener('change', filterJobs);
    workScheduleFilter.addEventListener('change', filterJobs);
    searchInput.addEventListener('input', filterJobs);

    initializeJobs();
});