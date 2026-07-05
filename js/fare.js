function calculateFare(distanceKm, mode){

    if(mode === "bus"){
        return Math.round(
            10 + distanceKm * 1.5
        );
    }

    if(mode === "metro"){
        return Math.round(
            20 + distanceKm * 2.5
        );
    }

    if(mode === "auto"){
        return Math.round(
            30 + distanceKm * 12
        );
    }

    return 0;
}
