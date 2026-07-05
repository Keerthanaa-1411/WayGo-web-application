let sourceMarker = null;
let destinationMarker = null;
let routeLine = null;
const ORS_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImFkNzYzNGVlNmY4MzQxMjJhNWNhODVlNGRjMGIwYjdiIiwiaCI6Im11cm11cjY0In0=";

// Comprehensive hardcoded metro stations in Hyderabad
const METRO_STATIONS_LIST = {
    'kukatpalli': { lat: 17.4732, lng: 78.4396, name: 'Kukatpalli Metro' },
    'kukatpally': { lat: 17.4732, lng: 78.4396, name: 'Kukatpalli Metro' },
    'miyapur': { lat: 17.4649, lng: 78.2832, name: 'Miyapur Metro' },
    'moosapet': { lat: 17.4719, lng: 78.4260, name: 'Moosapet Metro' },
    'jntu': { lat: 17.5041, lng: 78.3881, name: 'JNTU College' },
    'begumpet': { lat: 17.3914, lng: 78.4604, name: 'Begumpet Metro' },
    'secunderabad': { lat: 17.3653, lng: 78.4955, name: 'Secunderabad Metro' },
    'hitech': { lat: 17.4437, lng: 78.4285, name: 'Hi-Tech City Metro' },
    'balanagar': { lat: 17.4349, lng: 78.3881, name: 'Balanagar Metro' },
    'raidurg': { lat: 17.4421, lng: 78.3771, name: 'Raidurg Metro' },
    'lakdikapool': { lat: 17.3760, lng: 78.4531, name: 'Lakdi-ka-Pool Metro' },
    'nampally': { lat: 17.3674, lng: 78.4741, name: 'Nampally Metro' },
    'assembly': { lat: 17.3707, lng: 78.4834, name: 'Assembly Metro' },
    'tangarabasti': { lat: 17.3570, lng: 78.4956, name: 'Tangara Basti Metro' },
    'koti': { lat: 17.3733, lng: 78.4780, name: 'Koti Metro' },
    'ameerpet': { lat: 17.3999, lng: 78.4561, name: 'Ameerpet Metro' },
    'panjagutta': { lat: 17.3816, lng: 78.4538, name: 'Panjagutta Metro' },
    'st johns': { lat: 17.4018, lng: 78.4669, name: 'St. Johns Metro' },
    'madhapur': { lat: 17.4468, lng: 78.4322, name: 'Madhapur Metro' },
    'durgamcheru': { lat: 17.4619, lng: 78.4179, name: 'DurgamCheruvu Metro' }
};

const sourceIcon = L.icon({
    iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",

    shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",

    iconSize:[25,41],
    iconAnchor:[12,41]
});

const destinationIcon = L.icon({
    iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",

    shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",

    iconSize:[25,41],
    iconAnchor:[12,41]
});

function calculateDistance(lat1, lon1, lat2, lon2){
    const R = 6371;
    const dLat = (lat2-lat1) * Math.PI/180;
    const dLon = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2)
        + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R*c;
}

async function getCoordinates(place){
    try{
        // Check for metro station keywords first
        const lowerPlace = place.toLowerCase();
        for(const [key, value] of Object.entries(METRO_STATIONS_LIST)){
            if(lowerPlace.includes(key)){
                console.log('Found hardcoded metro station:', value.name);
                return { lat: value.lat, lng: value.lng };
            }
        }
        
        // If no metro match, use Overpass for metro/station searches
        if(place.toLowerCase().includes('metro') || place.toLowerCase().includes('station')){
            console.log('Searching for metro/station:', place);
            
            const stationName = place.replace(/metro|station/gi, '').trim();
            const query = `[out:json][timeout:30];(node["railway"="station"](17,78,18,79);way["railway"="station"](17,78,18,79);relation["railway"="station"](17,78,18,79););out center;`;
            
            try{
                const res = await fetch("https://overpass-api.de/api/interpreter",{
                    method:"POST",
                    headers:{"Content-Type":"application/x-www-form-urlencoded"},
                    body: `data=${encodeURIComponent(query)}`
                });
                const data = await res.json();
                console.log('Overpass returned', data.elements?.length || 0, 'metro stations');
                
                if(data.elements && data.elements.length > 0){
                    let bestMatch = null;
                    for(const el of data.elements){
                        const name = (el.tags?.name || '').toLowerCase();
                        if(name.includes(stationName.toLowerCase())){
                            bestMatch = el;
                            console.log('Found exact match:', name);
                            break;
                        }
                    }
                    
                    if(!bestMatch){
                        console.log('Available stations:', data.elements.map(el => el.tags?.name || 'Unknown').slice(0, 10));
                        bestMatch = data.elements[0];
                    }
                    
                    const lat = bestMatch.lat || (bestMatch.center?.lat);
                    const lng = bestMatch.lon || (bestMatch.center?.lon);
                    
                    if(lat && lng){
                        console.log('Found metro station via Overpass:', bestMatch.tags?.name, 'at', lat, lng);
                        return { lat, lng };
                    }
                }
            }catch(err){
                console.warn('Overpass metro search failed:', err.message);
            }
        }
        
        // Use OpenRouteService geocoding as fallback
        const response = await fetch(
            `https://api.openrouteservice.org/geocode/search?api_key=${ORS_API_KEY}&text=${encodeURIComponent(place)}&boundary.rect.min_lat=17&boundary.rect.max_lat=18&boundary.rect.min_lon=78&boundary.rect.max_lon=79`
        );
        if(!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        console.log('ORS geocoding for', place, ':', data.features?.length, 'results');
        
        if(data.features && data.features.length > 0){
            const [lng, lat] = data.features[0].geometry.coordinates;
            console.log('Using ORS result for', place, ':', lat, lng);
            return { lat, lng };
        }
        
        return null;
    }catch(err){ 
        console.warn(`getCoordinates failed for "${place}":`, err.message);
        return null;
    }
}

async function findRoute(){
    console.log('findRoute() called');
    try{
        const source = document.getElementById("source").value;
        const destination = document.getElementById("destination").value;

        console.log('Source:', source, 'Destination:', destination);
        if(!source || !destination){
            alert("Please enter source and destination");
            return;
        }

        let sourceCoords;
        if(source === "Current Location"){
            if(typeof currentLat === 'number' && typeof currentLng === 'number'){
                sourceCoords = { lat: currentLat, lng: currentLng };
            } else {
                alert('Current location not available. Allow location access and try again.');
                return;
            }
        } else {
            sourceCoords = await getCoordinates(source);
        }

        let destCoords = await getCoordinates(destination);

        if(!sourceCoords || !destCoords){
            // try exact search for destination with ORS geocoding
            if(!destCoords){
                try{
                    const response = await fetch(
                        `https://api.openrouteservice.org/geocode/search?api_key=${ORS_API_KEY}&text=${encodeURIComponent(destination)}&boundary.rect.min_lat=17&boundary.rect.max_lat=18&boundary.rect.min_lon=78&boundary.rect.max_lon=79`
                    );
                    if(response.ok){
                        const data = await response.json();
                        if(data.features && data.features.length > 0){
                            const [lng, lat] = data.features[0].geometry.coordinates;
                            destCoords = { lat, lng };
                        }
                    }
                }catch(err){ console.warn('Fallback geocoding failed:', err); }
            }

            if(!sourceCoords || !destCoords){
                alert("Couldn't find this location. Try a more specific name.");
                return;
            }
        }

        console.log('Coords resolved: source=', sourceCoords, 'dest=', destCoords);

        // update weather
        if(typeof getWeather === 'function'){
            getWeather(destCoords.lat, destCoords.lng);
        }

        // remove previous markers/route
        if(sourceMarker) map.removeLayer(sourceMarker);
        if(destinationMarker) map.removeLayer(destinationMarker);
        if(routeLine) map.removeLayer(routeLine);

        sourceMarker = L.marker([sourceCoords.lat, sourceCoords.lng], {icon: sourceIcon}).addTo(map).bindPopup(`<b>📍 Source</b><br>${source}`).openPopup();
        destinationMarker = L.marker([destCoords.lat, destCoords.lng], {icon: destinationIcon}).addTo(map).bindPopup(`<b>🎯 Destination</b><br>${destination}`);

        map.fitBounds([[sourceCoords.lat, sourceCoords.lng],[destCoords.lat, destCoords.lng]]);

        console.log('About to call drawRoute()');
        await drawRoute(sourceCoords, destCoords, source, destination);
    }catch(err){
        console.error('findRoute() error:', err, err.stack);
        alert('Error finding route: ' + err.message);
    }
}

async function drawRoute(sourceCoords, destCoords, sourceName, destName){
    try{
        console.log('drawRoute() called with coords:', sourceCoords, destCoords);
        console.log('Source name:', sourceName, 'Dest name:', destName);
        
        let distanceKm, durationMin, routePoints;
        let usedFallback = false;
        
        // Try to get routing from ORS
        try{
            const response = await fetch(`https://api.openrouteservice.org/v2/directions/driving-car/geojson`,{
                method: "POST",
                headers: { 
                    "Authorization": `Bearer ${ORS_API_KEY}`,
                    "Content-Type": "application/json" 
                },
                body: JSON.stringify({ coordinates: [[sourceCoords.lng, sourceCoords.lat],[destCoords.lng, destCoords.lat]] })
            });

            const data = await response.json();
            console.log('ORS response status:', response.status);
            
            if(response.ok && data && data.features && data.features[0]){
                const coords = data.features[0].geometry.coordinates;
                routePoints = coords.map(p => [p[1], p[0]]);
                
                const summary = data.features[0].properties.summary;
                distanceKm = (summary.distance / 1000);
                durationMin = Math.round(summary.duration / 60);
                
                console.log('Using ORS routing data');
            } else {
                console.warn('ORS routing failed, using distance-based fallback');
                usedFallback = true;
                distanceKm = calculateDistance(sourceCoords.lat, sourceCoords.lng, destCoords.lat, destCoords.lng);
                durationMin = Math.round((distanceKm / 30) * 60); // Assume 30 km/h average speed
                routePoints = [[sourceCoords.lat, sourceCoords.lng], [destCoords.lat, destCoords.lng]];
            }
        }catch(err){
            console.warn('ORS fetch failed:', err.message, 'using distance fallback');
            usedFallback = true;
            distanceKm = calculateDistance(sourceCoords.lat, sourceCoords.lng, destCoords.lat, destCoords.lng);
            durationMin = Math.round((distanceKm / 30) * 60);
            routePoints = [[sourceCoords.lat, sourceCoords.lng], [destCoords.lat, destCoords.lng]];
        }
        
        // Draw the route line
        if(routeLine) map.removeLayer(routeLine);
        routeLine = L.polyline(routePoints, { color: "#2563eb", weight: 6 }).addTo(map);
        map.fitBounds(routeLine.getBounds());

        // Fares (simple estimation based on distance)
        const busFare = Math.round(10 + distanceKm * 1.5);
        const metroFare = Math.round(20 + distanceKm * 2.5);
        const autoFare = Math.round(30 + distanceKm * 12);

        // Times
        const autoTime = durationMin;
        const busTime = Math.round(durationMin * 1.8);
        const metroTime = Math.round(durationMin * 0.7);

        // Update distance display
        const distanceEl = document.getElementById("distance");
        if(distanceEl) distanceEl.innerText = distanceKm.toFixed(2) + " km";

        // Generate recommendations
        try{
            const destLower = (destName || '').toLowerCase();
            let metroDest = null;
            let metroSource = null;

            // If the user explicitly searched for a metro station, use that exact station.
            if(destLower.includes('metro') || destLower.includes('station')){
                for(const [key, value] of Object.entries(METRO_STATIONS_LIST)){
                    if(destLower.includes(key)){
                        metroDest = {
                            id: key,
                            name: value.name,
                            lat: value.lat,
                            lng: value.lng,
                            tags: { name: value.name }
                        };
                        console.log('Using explicit destination metro:', value.name);
                        break;
                    }
                }
            }

            // For regular destinations such as malls or colleges, choose the nearest known metro station near the destination
            // only as a transfer point. The final destination remains the actual place entered by the user.
            if(!metroDest){
                metroDest = await getNearestMetro(destCoords.lat, destCoords.lng);
            }

            metroSource = await getNearestMetro(sourceCoords.lat, sourceCoords.lng);

            console.log('Metro availability: source=', metroSource ? metroSource.name : 'NOT FOUND', ', dest=', metroDest ? metroDest.name : 'NOT FOUND');

            const base = { distanceKm, busFare, metroFare, autoFare, busTime, metroTime, autoTime, durationMin };
            const options = await generateJourneyOptions(sourceCoords, destCoords, metroSource, metroDest, base, destName);
            console.log('Journey options generated:', options.length, 'options');
            renderJourneyOptions(options);
        }catch(err){
            console.error('Recommendation error', err);
        }
    }catch(err){
        console.error('drawRoute() error:', err, err.stack);
        alert('Error drawing route: ' + err.message);
    }
}

// Cache for metro searches to avoid rate limiting
const metroCache = {};
let lastOverpassCall = 0;

function getClosestKnownMetro(lat, lng){
    const candidates = Object.entries(METRO_STATIONS_LIST).map(([key, station]) => ({
        id: key,
        name: station.name,
        lat: station.lat,
        lng: station.lng,
        distanceKm: calculateDistance(lat, lng, station.lat, station.lng)
    }));

    candidates.sort((a, b) => a.distanceKm - b.distanceKm);
    const nearest = candidates[0];

    if(nearest && nearest.distanceKm <= 3.5){
        return {
            id: nearest.id,
            name: nearest.name,
            lat: nearest.lat,
            lng: nearest.lng,
            tags: { name: nearest.name }
        };
    }

    return null;
}

async function getNearestMetro(lat, lng){
    try{
        const cacheKey = `${lat.toFixed(4)}_${lng.toFixed(4)}`;
        if(metroCache[cacheKey]){
            console.log('Using cached metro for', cacheKey);
            return metroCache[cacheKey];
        }

        const knownMetro = getClosestKnownMetro(lat, lng);
        if(knownMetro){
            console.log('Using known nearby metro:', knownMetro.name);
            metroCache[cacheKey] = knownMetro;
            return knownMetro;
        }
        
        // Rate limiting: wait at least 2 seconds between Overpass calls
        const timeSinceLastCall = Date.now() - lastOverpassCall;
        if(timeSinceLastCall < 2000){
            await new Promise(resolve => setTimeout(resolve, 2000 - timeSinceLastCall));
        }
        
        const radius = 8000;
        const query = `[out:json][timeout:30];(node(around:${radius},${lat},${lng})["railway"="station"];node(around:${radius},${lat},${lng})["railway"="subway_entrance"];way(around:${radius},${lat},${lng})["railway"="station"];relation(around:${radius},${lat},${lng})["railway"="station"];);out center;`;
        
        console.log('Querying Overpass for metro at', lat, lng);
        lastOverpassCall = Date.now();
        
        const res = await fetch("https://overpass-api.de/api/interpreter",{ 
            method:"POST", 
            headers:{"Content-Type":"application/x-www-form-urlencoded"}, 
            body: `data=${encodeURIComponent(query)}` 
        });
        
        if(!res.ok){
            console.warn(`Overpass returned ${res.status}:`, res.statusText);
            metroCache[cacheKey] = null;
            return null;
        }
        
        const data = await res.json();
        
        if(!data.elements || data.elements.length === 0){
            console.log('No metro stations found near', lat, lng);
            metroCache[cacheKey] = null;
            return null;
        }
        
        const stations = data.elements.map(el => {
            const latC = el.lat || (el.center && el.center.lat);
            const lonC = el.lon || (el.center && el.center.lon);
            return { 
                id: el.id, 
                name: el.tags && el.tags.name ? el.tags.name : (el.tags && el.tags.ref ? el.tags.ref : 'Station'), 
                lat: parseFloat(latC), 
                lng: parseFloat(lonC), 
                tags: el.tags || {} 
            };
        }).filter(s => s.lat && s.lng);

        if(stations.length === 0){
            console.log('No valid metro stations after filtering');
            metroCache[cacheKey] = null;
            return null;
        }

        // Sort by distance and pick nearest
        const withDist = stations.map(s => ({
            ...s,
            distanceKm: calculateDistance(lat, lng, s.lat, s.lng)
        }));
        withDist.sort((a, b) => a.distanceKm - b.distanceKm);
        const nearest = withDist[0];

        console.log(`Metro search at [${lat.toFixed(4)}, ${lng.toFixed(4)}]: Found ${stations.length} stations`);
        console.log('Top 3:', withDist.slice(0, 3).map(s => `${s.name} (${s.distanceKm.toFixed(2)}km)`).join(' | '));
        console.log('Nearest metro:', nearest.name, 'at', nearest.distanceKm.toFixed(2), 'km');
        
        metroCache[cacheKey] = nearest;
        return nearest;
    }catch(err){
        console.error('getNearestMetro error:', err.message);
        return null;
    }
}

async function getRouteSummary(from, to, profile='driving-car'){
    try{
        const resp = await fetch(`https://api.openrouteservice.org/v2/directions/${profile}/geojson`,{
            method:'POST', headers:{ 'Authorization': ORS_API_KEY, 'Content-Type':'application/json' }, body: JSON.stringify({ coordinates:[[from.lng, from.lat],[to.lng,to.lat]] })
        });
        const json = await resp.json();
        const s = json.features && json.features[0] && json.features[0].properties && json.features[0].properties.summary;
        if(!s) return null;
        return { distanceKm: s.distance/1000, durationMin: Math.round(s.duration/60) };
    }catch(err){ console.error('ORS route error', err); return null; }
}

async function generateJourneyOptions(sourceCoords, destCoords, metroSource, metroDest, base, destName){
    const options = [];
    const straightDist = calculateDistance(sourceCoords.lat, sourceCoords.lng, destCoords.lat, destCoords.lng);
    const metroAllowed = straightDist >= 3 && metroSource && metroDest;

    console.log('Metro eligibility check: distance=', straightDist.toFixed(2), 'km, metroSource=', !!metroSource, ', metroDest=', !!metroDest, '=> metroAllowed=', metroAllowed);

    // Direct routes - to actual destination
    const destName_display = destName && destName !== 'Current Location' ? destName : 'Destination';
    options.push({ id:'direct-bus', title:'Direct Bus', segments:[{mode:'Bus', from:'Source', to: destName_display}], fare: base.busFare, time: base.busTime });
    options.push({ id:'direct-auto', title:'Direct Auto', segments:[{mode:'Auto', from:'Source', to: destName_display}], fare: base.autoFare, time: base.autoTime });

    if(metroAllowed){
        // Metro routes: calculate full journey Source → MetroSrc → MetroDest → Dest
        const sourceToMetroSrc = await getRouteSummary(sourceCoords, { lat: metroSource.lat, lng: metroSource.lng }, 'driving-car');
        const metroSrcToMetroDest = calculateDistance(metroSource.lat, metroSource.lng, metroDest.lat, metroDest.lng);
        const metroSpeedKmph = 35;
        const metroTravelTime = Math.max(2, Math.round(metroSrcToMetroDest / metroSpeedKmph * 60));
        const metroFareSeg = Math.round(20 + metroSrcToMetroDest * 2.5);
        
        // Distance from metro destination to final destination
        const metroDestToFinalDest = calculateDistance(metroDest.lat, metroDest.lng, destCoords.lat, destCoords.lng);
        const finalLegTime = Math.round((metroDestToFinalDest / 30) * 60); // Assume 30 km/h from metro to final dest
        const finalLegFare = Math.round(10 + metroDestToFinalDest * 1.5);

        if(sourceToMetroSrc){
            const busToMetroFare = Math.round(10 + sourceToMetroSrc.distanceKm * 1.5);
            const busToMetroTime = sourceToMetroSrc.durationMin;
            const totalBusMetroFare = busToMetroFare + metroFareSeg + finalLegFare;
            const totalBusMetroTime = busToMetroTime + metroTravelTime + finalLegTime;
            
            options.push({ 
                id:'bus-metro', 
                title:'Bus + Metro', 
                segments:[ 
                    {mode:'Bus', from:'Source', to: metroSource.name}, 
                    {mode:'Metro', from: metroSource.name, to: metroDest.name},
                    {mode:'Bus', from: metroDest.name, to: destName_display}
                ], 
                fare: totalBusMetroFare, 
                time: totalBusMetroTime 
            });

            const autoToMetroFare = Math.round(30 + sourceToMetroSrc.distanceKm * 12);
            const autoToMetroTime = sourceToMetroSrc.durationMin;
            const totalAutoMetroFare = autoToMetroFare + metroFareSeg + finalLegFare;
            const totalAutoMetroTime = autoToMetroTime + metroTravelTime + finalLegTime;
            
            options.push({ 
                id:'auto-metro', 
                title:'Auto + Metro', 
                segments:[ 
                    {mode:'Auto', from:'Source', to: metroSource.name}, 
                    {mode:'Metro', from: metroSource.name, to: metroDest.name},
                    {mode:'Auto', from: metroDest.name, to: destName_display}
                ], 
                fare: totalAutoMetroFare, 
                time: totalAutoMetroTime 
            });
        }
    }

    const filtered = options.filter(opt => { if(/metro/i.test(opt.title) && !metroAllowed) return false; return true; });
    const scored = filtered.map(opt => ({ ...opt, score: calculateScore(opt) }));
    return scored;
}

function calculateScore(option, weights = { time:1, fare:0.5 }){
    let score = weights.time * option.time + weights.fare * option.fare;
    if(/metro/i.test(option.title)) score *= 0.95;
    return score;
}

function renderJourneyOptions(options){
    const container = document.getElementById('journeyOptions');
    if(!container) return;
    container.innerHTML = '';
    options.sort((a,b)=> a.score - b.score);
    for(const opt of options){
        const card = document.createElement('div'); card.className = 'journey-card';
        const title = document.createElement('h4'); title.innerText = opt.title; card.appendChild(title);
        const routeP = document.createElement('p'); routeP.innerText = 'Route:'; card.appendChild(routeP);
        const routeList = document.createElement('p'); routeList.innerText = opt.segments.map(s => `${s.from} → ${s.to || 'Destination'} (${s.mode})`).join('\n'); routeList.style.whiteSpace = 'pre-line'; card.appendChild(routeList);
        const fareP = document.createElement('p'); fareP.innerText = 'Fare: ₹' + opt.fare; card.appendChild(fareP);
        const timeP = document.createElement('p'); timeP.innerText = 'Time: ' + opt.time + ' min'; card.appendChild(timeP);
        container.appendChild(card);
    }

    const best = options[0];
    const bestEl = document.getElementById('recommendation');
    if(best){
        const reason = /metro/i.test(best.title) ? 'Balanced fare and travel time.' : (/Auto/.test(best.title) ? 'Fast and convenient.' : 'Cheapest option.');
        bestEl.innerHTML = `${best.title}<br>Fare: ₹${best.fare}<br>Time: ${best.time} min<br><em>${reason}</em>`;
    } else {
        bestEl.innerText = '--';
    }
}

// expose for debug and ensure global access from app.js
try{
    window.findRoute = findRoute;
    console.log('route.js loaded: findRoute exported');
}catch(e){ console.warn('Could not export findRoute', e); }
