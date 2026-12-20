import unittest
import itertools
from ptskit import cycle, update, infer, simulate, step, mean, platoons, corridor, moments


class TestModels(unittest.TestCase):
    def test_mass_and_balance(self):
        p = [1.]
        for _ in range(10):
            for a,g in [(0.,False),(.7,False),(.4,True),(1.,True),(0.,True)]:
                q,b = step(p,a,g)
                self.assertAlmostEqual(sum(q),1)
                self.assertAlmostEqual(mean(q)-mean(p),a-b)
                p = q

    def test_six(self):
        z = cycle(3,.5)
        self.assertEqual([f['mean'] for f in z],[.5,1,1.5,.625,.125,0.])
        self.assertEqual(z[2]['hold'],[.875,.5,.125])
        self.assertEqual(z[3]['hold'],[0,.5,.125])
        self.assertEqual(2*sum(f['mean'] for f in z)/1.5,5)

    def test_moments(self):
        self.assertEqual(moments(.10,5),(.5,.2))
        with self.assertRaises(ValueError):
            moments(.40,4.1)

    def test_partial_observation(self):
        q,prior,post = update(.5,.5)
        self.assertAlmostEqual(q,1/3)
        self.assertAlmostEqual(sum(prior),1)
        self.assertAlmostEqual(post[1],4/21)
        self.assertAlmostEqual(sum(post[:3]),20/21)
        with self.assertRaises(ValueError):
            update(1,1)

    def test_grid(self):
        records = list(simulate())
        count = infer(records,False)
        ranks = infer(records,True)
        self.assertEqual(count['a'],count['phi'])
        self.assertLess(abs(ranks['a'][0]-.5),.05)
        self.assertLess(abs(ranks['phi'][0]-.15),.025)
        self.assertGreater(count['phi'][2]-count['phi'][1],ranks['phi'][2]-ranks['phi'][1])

    def test_platoon(self):
        for p in [.05,.65,1.]:
            joint,ind = [platoons(p,b) for b in (False,True)]
            for i in range(4):
                m = lambda rows: sum(x[i]*w for x,w in rows)
                self.assertAlmostEqual(m(joint),m(ind))
            for b in [False,True]:
                self.assertAlmostEqual(corridor(p,3,b)['delay'],0)
        self.assertGreater(corridor(.65,5)['delay'],corridor(.65,5,True)['delay'])

    def test_offset_against_repeated_cycles(self):
        # Verify the two-cycle shortcut against a direct queue simulation.
        for start in range(9):
            delay = 0
            for (a,x),(b,y) in itertools.product(platoons(.65),repeat=2):
                q = 0
                for cycle_number,row in enumerate((a,b,a,b)):
                    for tick,arrival in enumerate([0]*3+row+[0]*5):
                        q = max(0,q+arrival-int(start<=tick<start+4))
                        if cycle_number==3:
                            delay += q*x*y
            self.assertAlmostEqual(2*delay/2.6,corridor(.65,start)['delay'])


if __name__=='__main__':
    unittest.main()
