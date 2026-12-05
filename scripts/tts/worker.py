import json
import os
import subprocess
import sys
import wave


def synthesize(config):
    voice_dir = config["voiceDir"]
    sys.path.insert(0, voice_dir)

    from piper import PiperVoice
    from phonemize_lithuanian import LithuanianPhonemizer
    from skaiciu_pletiklis import isplesk
    from synth_reginute import ReginuteSynth, i_int16

    model_path = os.path.join(voice_dir, config["model"])
    voice = PiperVoice.load(model_path, config_path=model_path + ".json")
    synth = ReginuteSynth(
        voice,
        LithuanianPhonemizer(),
        length_scale=config.get("scale", 1.3),
        expand_text=isplesk,
    )

    work_dir = config["workDir"]
    os.makedirs(work_dir, exist_ok=True)
    results = []
    jobs = config["jobs"]
    total = len(jobs)

    for index, job in enumerate(jobs, start=1):
        text = job["text"]
        target = job["file"]
        os.makedirs(os.path.dirname(target), exist_ok=True)
        wav_path = os.path.join(work_dir, f"{index:06d}.wav")
        try:
            audio = synth.synthesize(text)
            with wave.open(wav_path, "wb") as handle:
                handle.setnchannels(1)
                handle.setsampwidth(2)
                handle.setframerate(synth.sr)
                handle.writeframes(i_int16(audio))
            subprocess.run(
                [
                    "afconvert",
                    "-f",
                    "m4af",
                    "-d",
                    "aac",
                    "-b",
                    "48000",
                    "-q",
                    "127",
                    wav_path,
                    target,
                ],
                check=True,
                capture_output=True,
            )
            results.append({"file": target, "duration": len(audio) / synth.sr})
        except Exception as error:
            print(f"  ошибка {index}: {error}", file=sys.stderr)
        finally:
            if os.path.exists(wav_path):
                os.remove(wav_path)
        if index % 25 == 0 or index == total:
            print(f"  {index}/{total}", file=sys.stderr)

    with open(config["resultPath"], "w", encoding="utf-8") as handle:
        json.dump(results, handle)


def main():
    with open(sys.argv[1], encoding="utf-8") as handle:
        config = json.load(handle)
    synthesize(config)


if __name__ == "__main__":
    main()
