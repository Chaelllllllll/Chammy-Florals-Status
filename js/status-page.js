// Status Page - Automated System Monitoring
// STANDALONE VERSION - Points to main production server
const API_BASE = 'https://chammyflorals.vercel.app';

console.log('API Base URL:', API_BASE);
console.log('Standalone status page - monitoring main server');

async function fetchStatus() {
    try {
        const url = `${API_BASE}/api/status/current`;
        console.log('Fetching status from:', url);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Status data received:', data);
        
        displayStatus(data);
        displayIncidents(data.activeIncidents || []);
        displayMetrics(data.metrics || {});

        document.getElementById('loading').style.display = 'none';
        document.getElementById('content').style.display = 'block';

        updateRefreshTime();
    } catch (error) {
        console.error('Error fetching status:', error);
        
        // If API is down, show manual status check
        showFallbackStatus(error);
    }
}

function showFallbackStatus(error) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').style.display = 'block';
    
    // Display outage status
    const fallbackData = {
        status: {
            overall_status: 'outage',
            website_status: 'outage',
            mobile_app_status: 'outage',
            database_status: 'outage',
            message: 'Unable to connect to monitoring system',
            last_check: new Date().toISOString()
        },
        activeIncidents: [{
            title: 'Monitoring System Connection Failed',
            description: `Cannot reach the status monitoring API. This may indicate a network issue or system outage. Error: ${error.message}`,
            severity: 'critical',
            status: 'ongoing',
            affected_systems: ['monitoring'],
            created_at: new Date().toISOString()
        }],
        metrics: {
            checks_performed: 0,
            database_response_time: 0,
            timestamp: new Date().toISOString()
        }
    };
    
    displayStatus(fallbackData);
    displayIncidents(fallbackData.activeIncidents);
    displayMetrics(fallbackData.metrics);
    updateRefreshTime();
    
    // Remove any existing warning banner first
    const existingWarning = document.getElementById('fallbackWarning');
    if (existingWarning) {
        existingWarning.remove();
    }
    
    // Add warning banner at the top of content
    const contentDiv = document.getElementById('content');
    if (contentDiv) {
        const warning = document.createElement('div');
        warning.id = 'fallbackWarning';
        warning.className = 'alert alert-danger mb-4';
        warning.style.borderLeft = '4px solid #dc3545';
        warning.innerHTML = `
            <div class="d-flex align-items-center justify-content-between flex-wrap">
                <div class="mb-2 mb-md-0">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <strong>Connection Issue:</strong> Unable to reach monitoring system. The status shown may not reflect current system state.
                </div>
                <button class="btn btn-sm btn-outline-danger" onclick="location.reload()">
                    <i class="fas fa-sync-alt me-1"></i> Retry Connection
                </button>
            </div>
        `;
        contentDiv.insertBefore(warning, contentDiv.firstChild);
    }
}

function displayStatus(data) {
    const { status } = data;

    // Overall status
    const statusMap = {
        operational: { text: 'All Systems Operational', icon: 'check-circle', class: 'operational' },
        degraded: { text: 'Partial System Outage', icon: 'exclamation-triangle', class: 'degraded' },
        outage: { text: 'Major System Outage', icon: 'times-circle', class: 'outage' },
        maintenance: { text: 'Scheduled Maintenance', icon: 'tools', class: 'maintenance' }
    };

    const overallStatus = statusMap[status.overall_status] || statusMap.operational;
    const overallStatusElement = document.getElementById('overallStatus');
    overallStatusElement.innerHTML = `
        <i class="fas fa-${overallStatus.icon}"></i> ${overallStatus.text}
    `;
    overallStatusElement.className = `status-${overallStatus.class}`;

    document.getElementById('overallBadge').innerHTML = `
        <span class="status-badge status-${overallStatus.class}">
            <i class="fas fa-circle"></i> ${status.overall_status.toUpperCase()}
        </span>
    `;

    if (status.message) {
        document.getElementById('statusMessage').textContent = status.message;
    }

    // Services
    const servicesGrid = document.getElementById('servicesGrid');
    const servicesList = [
        { name: 'Website', status: status.website_status, icon: 'globe' },
        { name: 'Mobile App', status: status.mobile_app_status, icon: 'mobile-alt' },
        { name: 'Database', status: status.database_status, icon: 'database' }
    ];

    servicesGrid.innerHTML = servicesList.map(service => {
        const statusInfo = statusMap[service.status] || statusMap.operational;
        return `
            <div class="service-card ${service.status !== 'operational' ? 'degraded' : ''}">
                <h3>
                    <i class="fas fa-${service.icon}"></i>
                    ${service.name}
                </h3>
                <span class="status-badge status-${statusInfo.class}">
                    <i class="fas fa-circle"></i> ${service.status.toUpperCase()}
                </span>
            </div>
        `;
    }).join('');
}

function displayIncidents(incidents) {
    const activeContainer = document.getElementById('activeIncidents');
    
    if (incidents.length === 0) {
        activeContainer.innerHTML = `
            <div class="no-incidents">
                <i class="fas fa-check-circle"></i>
                <p>No active issues detected</p>
                <small class="text-muted">All automated health checks passing</small>
            </div>
        `;
    } else {
        activeContainer.innerHTML = incidents.map(incident => renderIncident(incident)).join('');
    }
}

function displayMetrics(metrics) {
    const metricsDisplay = document.getElementById('metricsDisplay');
    
    if (!metrics || !metrics.checks_performed) {
        metricsDisplay.innerHTML = '<p class="text-muted">Loading metrics...</p>';
        return;
    }

    const dbResponseTime = metrics.database_response_time || 0;
    const dbColor = dbResponseTime < 500 ? '#48bb78' : dbResponseTime < 2000 ? '#ed8936' : '#f56565';

    metricsDisplay.innerHTML = `
        <div class="row">
            <div class="col-md-4 mb-3">
                <div class="metric-card">
                    <div class="card-body text-center">
                        <i class="fas fa-tachometer-alt fa-2x mb-2" style="color: ${dbColor};"></i>
                        <h6 class="text-muted">Database Response</h6>
                        <h3 style="color: ${dbColor};">${dbResponseTime}ms</h3>
                        <small class="text-muted">${dbResponseTime < 500 ? 'Excellent' : dbResponseTime < 2000 ? 'Good' : 'Slow'}</small>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-3">
                <div class="metric-card">
                    <div class="card-body text-center">
                        <i class="fas fa-check-double fa-2x mb-2 text-success"></i>
                        <h6 class="text-muted">Health Checks</h6>
                        <h3 class="text-success">${metrics.checks_performed}</h3>
                        <small class="text-muted">Automated tests</small>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-3">
                <div class="metric-card">
                    <div class="card-body text-center">
                        <i class="fas fa-clock fa-2x mb-2 text-info"></i>
                        <h6 class="text-muted">Last Check</h6>
                        <h3 class="text-info">${getTimeAgo(new Date(metrics.timestamp))}</h3>
                        <small class="text-muted">Auto-updates</small>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderIncident(incident) {
    const severityClass = `severity-${incident.severity}`;
    const cardClass = incident.status === 'resolved' ? 'resolved' : incident.severity === 'critical' ? 'critical' : '';
    const timeAgo = getTimeAgo(new Date(incident.created_at));

    return `
        <div class="incident-card ${cardClass}">
            <div class="incident-header">
                <div class="incident-title">${incident.title}</div>
                <div class="incident-time">${timeAgo}</div>
            </div>
            <div class="incident-description">${incident.description}</div>
            <span class="severity-badge ${severityClass}">
                ${incident.severity.toUpperCase()}
            </span>
            <span class="status-badge status-${incident.status === 'resolved' ? 'operational' : 'degraded'}">
                ${incident.status.toUpperCase()}
            </span>
        </div>
    `;
}

function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval === 1 ? '' : 's'} ago`;
        }
    }

    return 'Just now';
}

function updateRefreshTime() {
    const now = new Date();
    document.getElementById('refreshTime').textContent = 
        `Last updated: ${now.toLocaleTimeString()}`;
}

// Initial load
fetchStatus();

// Auto-refresh every 30 seconds
setInterval(fetchStatus, 30000);
