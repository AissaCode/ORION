import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

/**
 * Manages real Android microphone recording, permission requests,
 * playback, and immediate barge-in interruption.
 */
export class VoiceController {
  private recording: Audio.Recording | null = null;
  private sound: Audio.Sound | null = null;
  private onLevelChange?: (normalized: number) => void;

  public async requestMicPermission(): Promise<boolean> {
    const { granted } = await Audio.requestPermissionsAsync();
    return granted;
  }

  public async startRecording(onLevel?: (normalized: number) => void): Promise<void> {
    await this.stopPlayback();
    this.onLevelChange = onLevel;

    const granted = await this.requestMicPermission();
    if (!granted) {
      throw new Error('MIC_PERMISSION_DENIED');
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
      staysActiveInBackground: false,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY,
      (status) => {
        if (status.isRecording && typeof status.metering === 'number') {
          // Convert dB metering (-60..0) into smooth 0..1 level for orb/waves
          const normalized = Math.max(0, Math.min(1, (status.metering + 60) / 60));
          this.onLevelChange?.(normalized);
        }
      },
      120,
    );
    this.recording = recording;
  }

  public async stopRecordingAsDataUri(): Promise<string | null> {
    if (!this.recording) return null;
    const current = this.recording;
    this.recording = null;
    await current.stopAndUnloadAsync();
    const uri = current.getURI();
    this.onLevelChange?.(0);
    if (!uri) return null;

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:audio/m4a;base64,${base64}`;
  }

  public async cancelRecording(): Promise<void> {
    if (!this.recording) return;
    const current = this.recording;
    this.recording = null;
    await current.stopAndUnloadAsync().catch(() => undefined);
    this.onLevelChange?.(0);
  }

  public async playAudioUrl(url: string, onDone?: () => void): Promise<void> {
    await this.stopPlayback();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });

    const { sound } = await Audio.Sound.createAsync(
      { uri: url },
      { shouldPlay: true },
      (status) => {
        if (status.isLoaded && status.didJustFinish) {
          onDone?.();
        }
      },
    );
    this.sound = sound;
  }

  /**
   * Immediately stops ORION mid-sentence (barge-in interruption).
   */
  public async stopPlayback(): Promise<void> {
    if (!this.sound) return;
    const current = this.sound;
    this.sound = null;
    await current.stopAsync().catch(() => undefined);
    await current.unloadAsync().catch(() => undefined);
  }
}

export const voiceController = new VoiceController();
