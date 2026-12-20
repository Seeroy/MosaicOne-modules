# MosaicOne modules

**English** · [Русский](README.ru.md)

These are modules for [MosaicOne](https://github.com/Seeroy/MosaicOne), an AI assistant you run on your own server. To
install one, open Settings > Modules > Catalog in your hub.

| Module | What it does |
| --- | --- |
| [Car](modules/car) | fuel, repairs, tyres, maintenance and insurance |
| [Finance](modules/finance) | accounts, spending, receipts, bank statements and budgets |
| [Subscriptions](modules/subscriptions) | personal subscriptions, payment history and reminders on your hub |
| [Food](modules/food) | a food diary that counts calories from a photo, a phrase or a barcode |
| [Screen time](modules/screentime) | how long you sit at the computer and the phone, read from screenshots |
| [Sleep](modules/sleep) | your nights, read from screenshots of a watch app |
| [Sport](modules/sport) | workouts, programmes, records and the gym membership |
| [Study](modules/study) | lab works, homework and deadlines |
| [Work](modules/work) | a timer for working hours, with reports |

## How the catalog works

After a push to `main`, GitHub builds and signs the modules and publishes them, and hubs find the new versions themselves. A
version that is out is never changed. If a module has to be pulled, it goes into [`blocklist.json`](blocklist.json): it
leaves the catalog, and the hubs that have it warn their administrators.

## Development

You need [Bun](https://bun.sh) 1.4, and Docker for the tests.

```sh
bun run core      # takes the hub's packages from ../MosaicOne, or clones them
bun install
bun run validate
bun run typecheck
bun run --cwd modules/finance test
```

To try your changes in a hub, build the catalog and serve it. The second command prints the `MODULE_CATALOG_URL` to put into
the hub's `.env`.

```sh
bun run build
bun run serve
```

How to add a module or release a new version is in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
