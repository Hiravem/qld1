# thêm trực tiếp vào platformio.ini:

[env:esp32doit-devkit-v1]
platform = espressif32
board = esp32doit-devkit-v1
framework = arduino

lib_deps =
    miguelbalboa/MFRC522
    knolleary/PubSubClient
    madhephaestus/ESP32Servo

# Sau đó chỉ cần:
pio run