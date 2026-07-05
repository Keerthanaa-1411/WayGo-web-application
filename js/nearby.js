// nearby.js — provides nearby stops/stations with caching

const overpassCache = {}; // Cache Overpass results to speed up repeated queries

function debounce(fn, wait){
    let t;
    return function(...args){
        clearTimeout(t);
        t = setTimeout(()=> fn.apply(this, args), wait);
    };
}

async function showNearbyStops(placeName, containerId, inputId){
    if(!placeName) return;
    if(typeof getCoordinates !== 'function'){
        console.warn('getCoordinates not available');
        return;
    }

    const container = document.getElementById(containerId);
    if(!container) return;
    container.innerHTML = '<div style="padding:10px;color:#999;font-size:0.9em;">🔄 Loading stops...</div>';

    console.log(`showNearbyStops: ${placeName}`);
    const coords = await getCoordinates(placeName);
    if(!coords){ 
        console.warn('No coords found for', placeName);
        container.innerHTML = ''; 
        return; 
    }

    // Cache key
    const cacheKey = `${coords.lat.toFixed(3)}_${coords.lng.toFixed(3)}`;
    let data;
    
    if(overpassCache[cacheKey]){
        console.log('Using cached Overpass for', cacheKey);
        data = overpassCache[cacheKey];
    } else {
        const query = `[out:json][timeout:10];(node["railway"="station"](around:3000,${coords.lat},${coords.lng});node["highway"="bus_stop"](around:3000,${coords.lat},${coords.lng}););out;`;
        
        try{
            console.log('Fetching Overpass:', cacheKey);
            const response = await fetch("https://overpass-api.de/api/interpreter",{ method:"POST", body: query });
            if(!response.ok) throw new Error(`HTTP ${response.status}`);
            data = await response.json();
            console.log('Overpass success:', data.elements?.length, 'elements');
            overpassCache[cacheKey] = data;
        }catch(err){ 
            console.error('Overpass fetch error', err); 
            container.innerHTML = '<div style="padding:10px;color:#d32f2f;font-size:0.9em;">Error loading stops</div>';
            return; 
        }
    }

    // Clear the other dropdown
    if(containerId === 'sourceNearby'){
        const dest = document.getElementById('destinationNearby'); if(dest) dest.innerHTML = '';
    } else {
        const src = document.getElementById('sourceNearby'); if(src) src.innerHTML = '';
    }

    container.innerHTML = '';

    const stops = (data.elements || []).filter(el => el.tags && el.tags.name);
    console.log('Stops filtered:', stops.length);
    
    stops.sort((a,b)=>{
        const da = calculateDistance(coords.lat, coords.lng, a.lat, a.lon);
        const db = calculateDistance(coords.lat, coords.lng, b.lat, b.lon);
        return da - db;
    });

    if(stops.length === 0){
        container.innerHTML = '<div style="padding:10px;color:#999;font-size:0.9em;">No stops found</div>';
        return;
    }

    stops.slice(0, 10).forEach(stop => {
        const name = stop.tags.name;
        const distance = calculateDistance(coords.lat, coords.lng, stop.lat, stop.lon).toFixed(1);
        let emoji = '📍';
        if(stop.tags.railway) emoji = '🚇';
        if(stop.tags.highway === 'bus_stop') emoji = '🚌';

        const div = document.createElement('div');
        div.className = 'nearby-item';
        div.innerHTML = `<span>${emoji} ${name}</span><span class="nearby-distance">${distance} km</span>`;
        div.onclick = ()=>{
            const input = document.getElementById(inputId); if(input) input.value = name;
            container.innerHTML = '';
        };
        container.appendChild(div);
    });
}

async function showPlaceSuggestions(query, containerId, inputId){
    const container = document.getElementById(containerId);
    if(!container) return;
    if(!query || query.length < 2){ container.innerHTML = ''; return; }

    try{
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&q=${encodeURIComponent(query)}&limit=6`);
        const results = await resp.json();
        container.innerHTML = '';
        results.forEach(r => {
            const div = document.createElement('div');
            div.className = 'nearby-item';
            div.innerHTML = `<span>📍 ${r.display_name}</span><span class="nearby-distance">${r.type || ''}</span>`;
            div.onclick = ()=>{
                const input = document.getElementById(inputId); if(input) input.value = r.display_name;
                container.innerHTML = '';
                // show nearby stops for this selection
                showNearbyStops(r.display_name, containerId, inputId);
            };
            container.appendChild(div);
        });
    }catch(err){ console.error('Place suggestions error', err); }
}

// Nominatim autocomplete disabled due to CORS policy
// Use focus event instead to show nearby stops

function attachNearbyListeners(){
    const src = document.getElementById('source');
    const dest = document.getElementById('destination');
    if(!src || !dest){ console.warn('nearby.js: inputs missing'); return; }

    // Removed change listeners; focus/keyup handle nearby stops display

    src.addEventListener('focus', ()=>{ const dd = document.getElementById('destinationNearby'); if(dd) dd.innerHTML = ''; if(src.value.trim()) showNearbyStops(src.value.trim(), 'sourceNearby', 'source'); });
    dest.addEventListener('focus', ()=>{ const sd = document.getElementById('sourceNearby'); if(sd) sd.innerHTML = ''; if(dest.value.trim()) showNearbyStops(dest.value.trim(), 'destinationNearby', 'destination'); });

    document.addEventListener('click', (e)=>{
        if(!src.contains(e.target)) {
            const scont = document.getElementById('sourceNearby'); if(scont) scont.innerHTML = '';
        }
        if(!dest.contains(e.target)) {
            const dcont = document.getElementById('destinationNearby'); if(dcont) dcont.innerHTML = '';
        }
    });
}

if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', attachNearbyListeners);
} else {
    attachNearbyListeners();
}
