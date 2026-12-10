#!/bin/sh
set -eu
# Windows bind mounts do not preserve Linux ownership. Restrict runtime copies.
mkdir -p /tmp/ess-mqtt
cp /mosquitto/config/acl /tmp/ess-mqtt/acl
chown -R mosquitto:mosquitto /tmp/ess-mqtt
chmod 700 /tmp/ess-mqtt
chmod 600 /tmp/ess-mqtt/acl
exec mosquitto -c /mosquitto/config/mosquitto.conf
