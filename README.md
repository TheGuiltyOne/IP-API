# IP Lookup

A simple Flask app for looking up IPv4 address details from local DB-IP Lite databases.

## Screenshots

### App

![IP Lookup - dark](docs/app-dark.png)

### Documentation

![Documentation - dark](docs/docs-dark.png)

<details>
<summary>Terminal setup example</summary>

```text
$ python -m venv .venv
$ .\.venv\Scripts\Activate.ps1
$ pip install -r requirements.txt
$ python app.py
 * Serving Flask app 'app'
 * Running on http://127.0.0.1:8000
```

</details>

## Run

Python 3.10 or newer is recommended.

```powershell
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
python app.py
```

Open `http://localhost:8000`.

The following files need to be in the project root:

- `dbip-city-lite.mmdb`
- `dbip-asn-lite.mmdb`

## Docker

```powershell
docker build -t ip-lookup .
docker run --rm -p 8000:8000 ip-lookup
```

Docker builds require the two database files to be present in the build context.

## API

### Lookup

```text
GET /api/lookup?ip=8.8.8.8
```

```json
{
  "ip": "8.8.8.8",
  "country": "United States",
  "city": "Ashburn",
  "latitude": 39.0438,
  "longitude": -77.4874,
  "asn": 15169,
  "asn_org": "GOOGLE",
  "network": "8.8.8.0/24"
}
```

### Health

```text
GET /api/health
```

### Server-visible client address

```text
GET /api/my-ip
```

The "Use my IP" button tries to determine the browser's public address through ipify first. If that request fails, it falls back to `/api/my-ip`. Depending on the deployment, that fallback may be a proxy or private address.

## Data

City and ASN values are read from the local DB-IP Lite databases. Database files are ignored by Git. Check DB-IP's license before redistributing database files.

## License

MIT
