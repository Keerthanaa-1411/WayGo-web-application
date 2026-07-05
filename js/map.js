let currentLat = null;
let currentLng = null;

const map = L.map('map', {
    zoomControl: true,
    scrollWheelZoom: true,
    doubleClickZoom: true,
    dragging: true,
    touchZoom: true,
    boxZoom: true,
    keyboard: true,
    inertia: true,
    inertiaDeceleration: 2000,
    inertiaMaxSpeed: 3000
}).setView([17.4857, 78.3995], 14);
map.scrollWheelZoom.enable();
L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 20
    }
).addTo(map);

if (navigator.geolocation) {

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            currentLat = lat;
            currentLng = lng;
            map.setView([lat, lng], 15);

            L.circleMarker([lat, lng], {
    radius: 10,
    fillColor: "#2563eb",
    color: "#ffffff",
    weight: 3,
    opacity: 1,
    fillOpacity: 0.8
})
.addTo(map)
.bindPopup("📍 Your Location")
.openPopup();

L.circle([lat, lng], {
    radius: 200,
    color: "#60a5fa",
    fillColor: "#93c5fd",
    fillOpacity: 0.2
}).addTo(map);

        },

        function(error) {

            alert(
                "Location access denied. Showing default location."
            );

        }

    );

}

const mapContainer = document.getElementById("map");

mapContainer.addEventListener("wheel", function(e) {
    e.stopPropagation();
}, { passive: false });