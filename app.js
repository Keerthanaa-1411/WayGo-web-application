console.log('app.js loading');
const routeBtn = document.getElementById('routeBtn');
const currentLocationBtn = document.getElementById('currentLocationBtn');

if(routeBtn){
    routeBtn.addEventListener('click', (e)=>{
        e.preventDefault();
        console.log('routeBtn clicked');
        try{
            const fn = (typeof window.findRoute === 'function') ? window.findRoute : (typeof findRoute === 'function' ? findRoute : null);
            if(fn){
                fn().catch(err => console.error('findRoute error:', err));
            } else {
                console.warn('findRoute not found when clicking routeBtn');
                alert('Route function not available. Check console.');
            }
        }catch(err){ 
            console.error('routeBtn click handler error', err); 
            alert('Error: ' + err.message);
        }
    });
    console.log('Attached click wrapper to routeBtn');
} else { console.warn('routeBtn not found'); }

if(currentLocationBtn){
    currentLocationBtn.addEventListener('click', ()=>{
        console.log('currentLocationBtn clicked');
        if(navigator.geolocation){
            navigator.geolocation.getCurrentPosition((pos)=>{
                try{ currentLat = pos.coords.latitude; currentLng = pos.coords.longitude; }catch(e){ window.currentLat = pos.coords.latitude; window.currentLng = pos.coords.longitude; }
                document.getElementById('source').value = 'Current Location';
                console.log('Current location set by button', currentLat, currentLng);
            }, (err)=>{
                console.warn('Geolocation error', err);
                alert('Could not get current location. Please allow location access.');
            });
        } else {
            alert('Geolocation not supported');
        }
    });
} else { console.warn('currentLocationBtn not found'); }