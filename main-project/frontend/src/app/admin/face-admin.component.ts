/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import * as faceapi from 'face-api.js';

@Component({
  selector: 'nk-face-admin',
  standalone: false,
  templateUrl: './face-admin.component.html',
  styles: []
})
export class FaceAdminComponent implements OnInit {
  @ViewChild('video') videoEl!: ElementRef<HTMLVideoElement>;
  loadingModels = false;
  status = '';

  ngOnInit() {
    this.loadModels();
    this.startCamera();
  }

  async loadModels() {
    this.loadingModels = true;
    try {
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri('/assets/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/assets/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/assets/models')
      ]);
    } catch (err) {
      console.warn('Model load failed', err);
    }
    this.loadingModels = false;
  }

  async startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.videoEl.nativeElement.srcObject = stream;
    } catch (err) { console.error(err); }
  }

  async captureAndSave(empId: string) {
    this.status = 'Capturing...';
    const video = this.videoEl.nativeElement as HTMLVideoElement;
    const result = await faceapi.detectSingleFace(video).withFaceLandmarks().withFaceDescriptor();
    if (!result) { this.status = 'No face detected'; return; }
    const descriptor = Array.from(result.descriptor as any);
    // POST to backend
    const resp = await fetch(`${window.location.origin}/api/v1/face-signatures`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'ORG-001', employeeId: empId, label: 'admin-capture', descriptor })
    });
    const json = await resp.json();
    if (json.ok) this.status = 'Saved'; else this.status = 'Save failed';
  }
}
