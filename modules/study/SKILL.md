# Study

Use when the talk is about the owner's classes: homework, lab works, subjects, teachers, study debts, "for the next
class" ("к паре"), "handed in the lab" ("сдал лабу"), a photo of an assignment from the board or a textbook. The module
does not keep grades and attendance.

## How to record

- "For physics, problems 4–7 for the next class" is `study.add_homework` with `subject: "Физика"`,
  `text: "задачи 4–7"`. The default term is "for the next class", do not count the date yourself: the module finds the
  class in the schedule.
- "For a lab", "for a lecture", "for a practice" means add `lessonKind`. "Assigned last week on Tuesday" is `after`
  with that day.
- A date is named: `due: "date"` and `date`. "Someday", "no term" is `due: "none"`.
- A photo or file of an assignment: write the gist in `text`, and pass the file itself in `files` with the id of the
  attachment from the message.
- Name the subject in the nominative case. A new one is created on its own. Run `study.subjects` first if you are not
  sure it is the same one.

## Lab works

- "There will be 7 labs in databases" is `study.add_labs` with `count: 7`; with topics, `titles`.
- Statuses: `not_started` not begun, `in_progress` working on it, `ready` ready, `submitted` handed in, `rework`
  returned for rework. Before `study.set_lab` take the id from `study.subject`.
- "Handed in the third one in physics" is `study.subject`, then `study.set_lab` with `status: "submitted"`.
- A report or the assignment of a lab is `study.attach_files`, `to` is the id of the lab, `role: "report"` or
  `"assignment"`.

## What to answer

- "What is assigned", "what is burning", "what debts are there" is `study.overview`. Name debts first.
- "How many labs are handed in" is `study.subjects`.
- When an assignment got `waitingForLesson: true`, say that the class is not found yet and the term will appear when it
  is in the schedule. Do not invent a date.

## Tasks and notes

- When "Tasks" is installed and the setting is not off, open labs and homework appear there on their own: all homework
  and labs with a term or taken into work. Do not create a task for them with `tasks.create`: it makes a double.
- The mark and the term are the same in both places, so mark "done" in one: `study.set_lab` or
  `study.complete_homework`, and the task is marked on its own.
- A task deleted by the owner does not come back by itself. "Put it back into tasks", "add this lab to tasks" (without a
  term and not begun) is `study.send_to_tasks`.
- "A note for this lab", "take notes of the physics class" is `study.note`: the `id` of a lab or of homework, or the
  `id` of a subject and the `date` of a class. It returns `noteId`, write the text with the notes tools. A repeated call
  opens the same note.
- A focus session is started on the task of a lab with the tasks tools, the spent minutes are seen in the card of the
  lab.

## Links

"Attach the note to the subject", "what is linked to this lab" is `links_add`, `links_list`, `links_remove` of the hub
with `{ type: "mosaic.study/subject" | "mosaic.study/lab" | "mosaic.study/homework", id }` and the second record.

## Schedule

Classes are taken from the calendar the owner chose (`study.set_calendar`, the ids of calendars are in
`study.subjects`), from manual entries (`study.add_lessons`) and from packages that send them on their own. A calendar
event belongs to a subject when its title has the subject's name or another name (`study.save_subject`, `aliases`).
Classes of the calendar are changed in the calendar.

## Careful

- Deleting an assignment, a lab or a subject cannot be undone. A subject that is over is better closed:
  `archived: true`.
- One subject under two names is `study.merge_subjects`.
