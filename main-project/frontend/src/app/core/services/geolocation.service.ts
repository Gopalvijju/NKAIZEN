import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  
  getCurrentPosition(): Observable<GeolocationPosition> {
    return new Observable((observer) => {
      if (!navigator.geolocation) {
        observer.error('Geolocation is not supported by your browser');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          observer.next(position);
          observer.complete();
        },
        (error) => {
          let msg = 'Unknown error';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              msg = 'User denied the request for Geolocation';
              break;
            case error.POSITION_UNAVAILABLE:
              msg = 'Location information is unavailable';
              break;
            case error.TIMEOUT:
              msg = 'The request to get user location timed out';
              break;
          }
          observer.error(msg);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  }

  /**
   * Watch the position of the user
   */
  watchPosition(): Observable<GeolocationPosition> {
    return new Observable((observer) => {
      const watchId = navigator.geolocation.watchPosition(
        (position) => observer.next(position),
        (error) => observer.error(error),
        { enableHighAccuracy: true }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    });
  }
}
