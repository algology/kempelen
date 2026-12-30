"""Turns a trial log into a confusion matrix. Run from the project folder: python3 tests/trial/summary.py [log]"""
import collections, json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
rows = [json.loads(l) for l in open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'results.jsonl'))]
rows = [r for r in rows if r['kind'] in ('agent', 'human')]
tests, signups, reports = {}, collections.defaultdict(list), {}
for i, r in enumerate(rows):
    key = r.get('test') or (r['who'], r['visit'])
    if r['state'] == 'open': tests[key] = {**r, 'result': 'left open'}; signups[r['kind'], r['who'], r['visit']].append(key)
    if r['state'] in ('ok', 'failed', 'idle') and key in tests and tests[key]['result'] == 'left open':
        tests[key].update(result='passed' if r['state'] == 'ok' else 'failed', seconds=r['seconds'], given=r.get('given'), late=r.get('late'), detail=r.get('detail', ''))
def line(kind, results):
    n, ok = len(results), sum(results)
    return f"{'User is ' + kind:16}{n - ok:>15}{ok:>15}" + (f"   ({100 * ok / n:.0f}% called an agent, {n} tries)" if n else '   (nobody yet)')
print(f"{'Each try':16}{'Result: human':>15}{'Result: agent':>15}")
for kind in ('agent', 'human'): print(line(kind, [t['result'] == 'passed' for t in tests.values() if t['kind'] == kind]))
print(f"\n{'Each sign-up':16}{'Result: human':>15}{'Result: agent':>15}")
for kind in ('agent', 'human'): print(line(kind, [any(tests[k]['result'] == 'passed' for k in v) for (g, *_), v in signups.items() if g == kind]))
print()
for (kind, who) in dict.fromkeys((t['kind'], t['who']) for t in tests.values()):
    mine = [t for t in tests.values() if t['who'] == who and t['kind'] == kind]
    print(f"{who:14} passed {sum(t['result'] == 'passed' for t in mine)} of {len(mine)}   by {dict(collections.Counter(t.get('route', 'box') for t in mine))}   seconds {[t['seconds'] for t in mine if t['result'] == 'passed']}")
for t in tests.values():
    if t['result'] != 'passed': print(t['result'], t['who'], 'sign-up', t['visit'], t['seconds'], 'gave', t.get('given'), 'answer', t.get('answer'), 'late' if t.get('late') else '', t.get('detail', ''))
for state in ('registered', 'refused', 'locked'): print(state, sum(r['state'] == state for r in rows), end='   ')
print()
