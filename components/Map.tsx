import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Job } from '../types';
import { MapPin, Navigation, Loader2 } from 'lucide-react';

// Fix for default Leaflet marker icons in React
const iconUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";
const iconRetinaUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png";
const shadowUrl = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
    iconUrl,
    iconRetinaUrl,
    shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapProps {
    mode: 'view' | 'picker';
    jobs?: Job[]; // For view mode
    initialLocation?: { lat: number; lng: number };
    onLocationSelect?: (lat: number, lng: number, address: string) => void; // For picker mode
    onCenterChange?: (lat: number, lng: number) => void; // For real-time updates
    height?: string;
    autoLocate?: boolean; // New prop to trigger geolocation on load
}

// Component to handle map clicks
const LocationPicker = ({ onSelect }: { onSelect: (lat: number, lng: number) => void }) => {
    useMapEvents({
        click(e) {
            onSelect(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
};

// Component to fly to location
const ChangeView = ({ center }: { center: [number, number] }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, map.getZoom(), { animate: true });
        }
    }, [center, map]);
    return null;
};

// Component to track movements
const MovementTracker = ({ onMove }: { onMove: (lat: number, lng: number) => void }) => {
    useMapEvents({
        moveend(e) {
            const center = e.target.getCenter();
            onMove(center.lat, center.lng);
        }
    });
    return null;
};

export const Map: React.FC<MapProps> = ({ mode, jobs, initialLocation, onLocationSelect, onCenterChange, height = "300px", autoLocate = false }) => {
    const defaultCenter: [number, number] = [28.6139, 77.2090]; // New Delhi
    const [center, setCenter] = useState<[number, number]>(
        initialLocation ? [initialLocation.lat, initialLocation.lng] : defaultCenter
    );
    const [markerPosition, setMarkerPosition] = useState<[number, number] | null>(
        initialLocation ? [initialLocation.lat, initialLocation.lng] : null
    );
    const [loadingLocation, setLoadingLocation] = useState(false);

    // Effect to update center if initialLocation prop changes
    useEffect(() => {
        if (initialLocation) {
            setCenter([initialLocation.lat, initialLocation.lng]);
            setMarkerPosition([initialLocation.lat, initialLocation.lng]);
        }
    }, [initialLocation]);

    // Effect for Auto Locate on mount
    useEffect(() => {
        if (autoLocate) {
            handleLocateMe();
        }
    }, []); // Empty dependency array ensures it runs once on mount

    const handleLocateMe = () => {
        setLoadingLocation(true);
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const newPos: [number, number] = [position.coords.latitude, position.coords.longitude];
                    setCenter(newPos);
                    setLoadingLocation(false);
                    
                    // If in picker mode, automatically select this location
                    if (mode === 'picker') {
                        handleLocationSelect(newPos[0], newPos[1]);
                    }
                    if (onCenterChange) {
                        onCenterChange(newPos[0], newPos[1]);
                    }
                },
                (error) => {
                    console.error("Geolocation error:", error);
                    setLoadingLocation(false);
                    // Don't alert aggressively, just log
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        } else {
            setLoadingLocation(false);
        }
    };

    const handleLocationSelect = async (lat: number, lng: number) => {
        setMarkerPosition([lat, lng]);
        
        if (onLocationSelect) {
            try {
                // Using OSM Nominatim for reverse geocoding
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                const data = await response.json();
                
                // Construct a better address string
                const addr = data.address || {};
                const displayAddr = [
                    addr.road || addr.building,
                    addr.suburb || addr.neighbourhood,
                    addr.city || addr.town || addr.village,
                    addr.state
                ].filter(Boolean).join(', ') || data.display_name;

                onLocationSelect(lat, lng, displayAddr);
            } catch (error) {
                console.error("Geocoding failed", error);
                onLocationSelect(lat, lng, `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
            }
        }
    };

    return (
        <div className="relative rounded-xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
            <MapContainer 
                center={center} 
                zoom={13} 
                style={{ height: height, width: "100%", zIndex: 10 }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <ChangeView center={center} />

                {onCenterChange && <MovementTracker onMove={onCenterChange} />}

                {mode === 'picker' && (
                    <>
                        <LocationPicker onSelect={handleLocationSelect} />
                        {markerPosition && <Marker position={markerPosition} />}
                    </>
                )}

                {mode === 'view' && jobs && jobs.map(job => (
                    <Marker key={job.id} position={[job.location.lat, job.location.lng]}>
                        <Popup>
                            <div className="text-sm">
                                <h3 className="font-bold">{job.title}</h3>
                                <p>₹{job.budget}/day</p>
                                <p>{job.location.address.substring(0, 30)}...</p>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
            
            <button 
                onClick={handleLocateMe}
                type="button"
                className="absolute top-2 right-2 z-[400] bg-white text-blue-600 p-2 rounded-lg shadow-md hover:bg-gray-50 border border-gray-200 flex items-center justify-center"
                title="Locate Me"
            >
                {loadingLocation ? <Loader2 size={20} className="animate-spin" /> : <Navigation size={20} />}
            </button>
        </div>
    );
};