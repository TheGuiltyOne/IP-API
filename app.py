from pathlib import Path

from flask import Flask, jsonify, render_template, request
import geoip2.database
import geoip2.errors
import ipaddress
import os


app = Flask(__name__)

base_dir = Path(__file__).resolve().parent
city_reader = geoip2.database.Reader(base_dir / "dbip-city-lite.mmdb")
asn_reader = geoip2.database.Reader(base_dir / "dbip-asn-lite.mmdb")


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/docs")
def docs():
    return render_template("docs.html")


@app.route("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "databases": {
            "city": city_reader.metadata().database_type,
            "asn": asn_reader.metadata().database_type,
        },
    })


@app.route("/api/my-ip")
def my_ip():
    ip = request.remote_addr
    if not ip:
        return jsonify({"error": "Could not determine client address"}), 400

    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        return jsonify({"error": "Invalid client address"}), 400

    if address.version != 4:
        return jsonify({"error": "IPv4 is required"}), 400

    return jsonify({"ip": str(address)})


@app.route("/api/lookup")
def lookup():
    ip = request.args.get("ip", "").strip() or request.remote_addr
    if not ip:
        return jsonify({"error": "Enter an IP address"}), 400

    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        return jsonify({"error": "Invalid IP address"}), 400

    if address.version != 4:
        return jsonify({"error": "IPv4 is required"}), 400

    try:
        city = city_reader.city(ip)
        asn = asn_reader.asn(ip)
    except geoip2.errors.AddressNotFoundError:
        return jsonify({"error": "Address not found"}), 404
    except geoip2.errors.GeoIP2Error:
        return jsonify({"error": "Lookup failed"}), 404

    return jsonify({
        "ip": str(address),
        "country": city.country.name or "Unknown",
        "city": city.city.name or "Unknown",
        "latitude": city.location.latitude,
        "longitude": city.location.longitude,
        "asn": asn.autonomous_system_number,
        "asn_org": asn.autonomous_system_organization,
        "network": str(asn.network) if asn.network else None,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
