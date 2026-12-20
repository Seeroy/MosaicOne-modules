# Work

Working hours: a timer, entries written after the fact, work projects and tags, a weekly norm and reports.

## When to use

- "Started working on the report", "начал работу над отчётом": `work.start` with the `project`. Read `work.status`
  first and reuse the name of an existing project when one fits; else name the project shortly ("Отчёт") and keep
  details in `note`. A timer that already runs is closed at the same minute. Runs at once, can be undone.
- "Done", "закончил работу", "ушёл с работы": `work.stop`. When another time is said ("закончил в 18:30"), pass `at`.
- "How much did I work today?", "сколько осталось до нормы": `work.status`.
- "Report for the week or month", "на что ушло время": `work.report`; to show the chart, `show_view` with
  `work.report` (`period`: `day`, `week`, `month`).
- "Yesterday I worked 10 to 13 on Acme": `work.add` with `start`, `end`, `project`.
- "Fix yesterday's entry", "it was another project": `work.entries` to find the id, then `work.update`.
- "Delete that entry": `work.entries`, then `work.remove` (asks first).
- "Rename the project", "that project is over": `work.update_project`.
- A CSV file is saved with the button "CSV" on the screen `/m/work`, no tool sends it to the chat.

## Rules

- Times are the wall clock of the owner, `YYYY-MM-DDTHH:mm`, with no offset; nothing can be written ahead of time.
- Never guess an id, look it up with `work.entries` or `work.status`.
- A focus session of the tasks module is not work by itself: the owner taps the button of its notification.
  `work.count_focus` is only for that button.
- Say durations as hours and minutes, not as a bare number of minutes.

## Links

"Attach the note to this entry", "what is linked to the project?": `links_add`, `links_list`, `links_remove` of the hub
with `{ type: "mosaic.work/entry" | "mosaic.work/project", id }` and the other record. Ids come from `work.entries`.
