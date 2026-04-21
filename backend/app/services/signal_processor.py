import numpy as np
from scipy import signal
from datetime import datetime
from typing import Tuple, List
from ..models.sensor import SensorPayload
from ..models.signal import ProcessedVitals


class SignalProcessor:
    def __init__(self, sampling_rate: int = 100):
        self.sampling_rate = sampling_rate
        self.nyquist = sampling_rate / 2
        self.cutoff_freq = 4.0  # Hz
        
        # Design Butterworth filter coefficients
        self.butter_b, self.butter_a = signal.butter(
            4, 
            self.cutoff_freq / self.nyquist, 
            btype='low', 
            analog=False
        )
    
    def remove_dc_offset(self, data: np.ndarray) -> np.ndarray:
        """Step A: Remove DC offset by subtracting mean"""
        return data - np.mean(data)
    
    def apply_lowpass_filter(self, data: np.ndarray) -> np.ndarray:
        """Step B: Apply 4th-order Butterworth low-pass filter at 4 Hz"""
        return signal.filtfilt(self.butter_b, self.butter_a, data)
    
    def pan_tompkins_peak_detection(self, filtered_ir: np.ndarray) -> np.ndarray:
        """Step C: Pan-Tompkins peak detection algorithm"""
        # Differentiate the signal
        differentiated = np.diff(filtered_ir)
        
        # Square the differentiated signal
        squared = differentiated ** 2
        
        # Moving window integration (window=15 samples)
        window_size = 15
        integrated = np.convolve(squared, np.ones(window_size)/window_size, mode='same')
        
        # Find peaks using scipy.signal.find_peaks
        peaks, _ = signal.find_peaks(
            integrated, 
            distance=40,  # min_distance=40 samples
            height=np.percentile(integrated, 75)  # threshold at 75th percentile
        )
        
        return peaks
    
    def calculate_heart_rate(self, peaks: np.ndarray) -> Tuple[float, float]:
        """Step D: Calculate heart rate from peak indices"""
        if len(peaks) < 2:
            return 0.0, 0.0  # Not enough peaks
        
        # Calculate RR intervals in samples
        rr_intervals_samples = np.diff(peaks)
        
        # Convert to milliseconds
        rr_intervals_ms = (rr_intervals_samples / self.sampling_rate) * 1000
        
        # Calculate mean RR interval
        mean_rr_ms = np.mean(rr_intervals_ms)
        
        # Calculate heart rate in BPM
        heart_rate_bpm = 60000 / mean_rr_ms if mean_rr_ms > 0 else 0.0
        
        return heart_rate_bpm, mean_rr_ms
    
    def calculate_spo2(self, red_filtered: np.ndarray, ir_filtered: np.ndarray) -> float:
        """Step E: Calculate SpO2 using the standard empirical formula"""
        # Calculate AC and DC components for red channel
        ac_red = np.max(red_filtered) - np.min(red_filtered)
        dc_red = np.mean(red_filtered)
        
        # Calculate AC and DC components for IR channel
        ac_ir = np.max(ir_filtered) - np.min(ir_filtered)
        dc_ir = np.mean(ir_filtered)
        
        # Avoid division by zero
        if dc_red == 0 or dc_ir == 0:
            return 95.0  # Default SpO2 value
        
        # Calculate R ratio
        R = (ac_red / dc_red) / (ac_ir / dc_ir)
        
        # Calculate SpO2 using standard empirical formula
        spo2 = 110 - 25 * R
        
        # Clamp SpO2 between 70 and 100
        spo2 = np.clip(spo2, 70.0, 100.0)
        
        return float(spo2)
    
    def assess_signal_quality(self, peaks: np.ndarray, data_length: int) -> str:
        """Assess signal quality based on peak count"""
        expected_peaks = (data_length / self.sampling_rate) * 1.2  # Expected ~1.2 peaks per second
        peak_ratio = len(peaks) / expected_peaks if expected_peaks > 0 else 0
        
        if peak_ratio >= 0.8:
            return "good"
        elif peak_ratio >= 0.5:
            return "fair"
        else:
            return "poor"
    
    def process_signal(self, payload: SensorPayload) -> ProcessedVitals:
        """Complete signal processing pipeline"""
        try:
            # Convert to numpy arrays
            red_raw = np.array(payload.red_raw, dtype=float)
            ir_raw = np.array(payload.ir_raw, dtype=float)
            
            # Step A: DC Offset Removal
            red_no_dc = self.remove_dc_offset(red_raw)
            ir_no_dc = self.remove_dc_offset(ir_raw)
            
            # Step B: Butterworth Low-pass Filter
            red_filtered = self.apply_lowpass_filter(red_no_dc)
            ir_filtered = self.apply_lowpass_filter(ir_no_dc)
            
            # Step C: Pan-Tompkins Peak Detection
            peaks = self.pan_tompkins_peak_detection(ir_filtered)
            
            # Step D: Heart Rate Calculation
            heart_rate_bpm, rr_interval_ms = self.calculate_heart_rate(peaks)
            
            # Step E: SpO2 Calculation
            spo2_pct = self.calculate_spo2(red_filtered, ir_filtered)
            
            # Signal Quality Assessment
            signal_quality = self.assess_signal_quality(peaks, len(ir_raw))
            
            return ProcessedVitals(
                heart_rate_bpm=heart_rate_bpm,
                spo2_pct=spo2_pct,
                rr_interval_ms=rr_interval_ms,
                signal_quality=signal_quality,
                processed_at=datetime.utcnow()
            )
            
        except Exception as e:
            # Return default values if processing fails
            return ProcessedVitals(
                heart_rate_bpm=0.0,
                spo2_pct=95.0,
                rr_interval_ms=0.0,
                signal_quality="poor",
                processed_at=datetime.utcnow()
            )


# Global processor instance
signal_processor = SignalProcessor()
