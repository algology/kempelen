/* A small public set of sentences, so that anybody can run Kempelen. To use it:
     cp server/wording.sample.mjs server/wording.mjs
   Write your own sentences before you go live. Everybody can read these, and a script that has the
   sentences passes every test. Git ignores server/wording.mjs, which keeps your own set private.

   The first character says what a sentence does to the count.
     ^ opening   + adds   - takes away   = changes nothing   > corrects a number   ~ looks like a correction but is not
   {A} {B} people   {x} a number of things   {p} "in the drawer"   {s} "the drawer"   {e} "in the bin"   {f} "the bin"
   {one|many} depends on the number   {d} the number first given   {r} the right number   {w} a wrong number
   The sentences of each kind are dealt in turn into two halves, a and b. Each half needs at least
   10 that add, 10 that take away, 6 that change nothing, 5 corrections and 10 false ones, 7 of them with no number. */
export const WORDING = String.raw`
^To begin with, {list} are {p}.
^This morning there are {list} {p}.
^The list on the door says that {list} are {p}.
^The shift starts with {list} {p}.
+{A} puts {x} {p}.
+{A} carries {x} from {f} to {s}.
+{A} arrives with {x} and leaves {it|them} {p}.
+{A} adds {x} to what is already {p}.
+{A} spots {x} {e} and walks {it|them} over to {s}.
+{A} buys {x} and stores {it|them} {p}.
+{A} brings back {x} that used to be {p}.
+{A} orders {x}, and the delivery is now {p}.
+{A} makes {x} by hand and sets {it|them} down {p}.
+{A} wins {x} in a raffle and keeps {it|them} {p}.
+{A} returns {x} borrowed from {s} last week.
+{A} drops off {x} {p}.
+{A} lines up {x} next to the others {p}.
+{A} unpacks {x} and finds room for {it|them} {p}.
+{A} swaps a painting for {x}, now {p}.
+{A} collects {x} from the post office and brings {it|them} to {s}.
+{A} slides {x} over from {f} to {s}.
+{A} hides {x} {p} for a birthday surprise.
+{A} donates {x}, now {p} with the rest.
+{A} rolls {x} up to {s} and leaves {it|them} there.
-{A} takes {x} from {s}.
-{A} carries {x} from {s} to {f}.
-{A} leaves with {x} that {was|were} {p}.
-{A} removes {x} from what is {p}.
-{A} spots {x} {p} and walks {it|them} over to {f}.
-{A} sells {x} from {s} to a neighbour.
-{A} returns {x} from {s} to the shop.
-{A} posts {x} from {s} to a cousin abroad.
-{A} throws out {x} that {was|were} {p}.
-{A} loses {x} from {s} in a bet and hands {it|them} over.
-{A} borrows {x} from {s} and has not come back.
-{A} clears away {x} that {was|were} {p}.
-{A} packs {x} from {s} into a suitcase and goes home.
-{A} lends {x} from {s} to the office next door.
-{A} swaps {x} from {s} for a painting.
-{A} drives off with {x} from {s} on the back seat.
-{A} slides {x} over from {s} to {f}.
-{A} gives away {x} that {was|were} {p}.
-{A} sends {x} from {s} away for repairs.
-{A} rolls {x} from {s} down the road and out of sight.
={A} counts {x} {p} and writes nothing down.
={A} plans to take {x} from {s} but never does.
={A} thinks about putting {x} {p} and decides against it.
={A} picks up {x} {p}, then puts {it|them} straight back.
={A} asks the price of {x} {p} and walks away.
={A} dusts {x} {p}.
={A} turns {x} {p} to face the window.
={A} takes a photo of {x} {p}.
={A} draws a picture of {x} {p}.
={A} trips over {x} {p} and apologises.
={A} carries {x} from {f} as far as {s}, then all the way back.
={A} orders {x} for {s}, but the order is cancelled.
>Correction: {A} moved {r}, not {d}.
>{A} miscounted and in truth moved {r}.
>The number for {A} was wrong and should be {r}.
>{B} checks, and {A} moved {r} rather than {d}.
>For {A}, change {d} to {r}.
>That was a mistake about {A}, who moved {r}.
>{A} admits to having moved {r}, not {d}.
>The real number for {A} is {r}.
>{B} misread the note about {A}, which says {r}.
>Make it {r} for {A} and not {d}.
~The report about {A} is checked and stands as written.
~{B} checks what was said about {A} and finds no mistake.
~{B} doubts the note about {A}, but the note is right.
~A correction about {A} is suggested and then withdrawn.
~The line about {A} is read out twice and stays the same.
~{A} asks whether a correction is needed, and none is.
~{B} apologises to {A} for a mistake in another report.
~The note about {A} has a spelling mistake and nothing worse.
~{B} crosses out the line about {A}, then writes it again unchanged.
~A second witness agrees with what was said about {A}.
~{A} worries about a mistake, but there is none.
~The manager signs the note about {A} without any changes.
~{B} wants to change the report on {A} and is told that it is correct.
~An error about {A} turns out to be a smudge on the glass.
~{B} heard {w} for {A}, but {d} is correct.
~It was {d} for {A}, as the report says, and not {w}.
~{B} says that {A} moved {w}, and {B} is wrong.
~The number for {A} is still {d}, whatever {B} claims.
~Somebody wrote {w} beside {A} and was wrong to.
~{A} moved exactly {d}, just as reported.
`.trim().split('\n').map(line => ({kind: line[0], text: line.slice(1)}));
