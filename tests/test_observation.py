import unittest

from ptskit import filter_red, project, unproject, step


class TestObservations(unittest.TestCase):
    def test_projection(self):
        self.assertEqual(project(4.5,22.5),(6,3))
        self.assertEqual(project(10.5,22.5),(12,3))
        for n in range(20):
            self.assertEqual(project(*unproject(5,n)),(5,n))
            self.assertEqual(unproject(n,0),(n,0))

    def test_filter(self):
        p=list(filter_red([None]*9+[8]))
        self.assertAlmostEqual(p[8][0],((1-.55)/(1-.055))**9)
        self.assertEqual(p[9],[0.]*8+[1.])
        self.assertEqual(list(filter_red([None,1,2],phi=1))[-1],[0.,0.,1.])
        with self.assertRaises(ValueError):
            list(filter_red([None,2],phi=1))

    def test_residual(self):
        p=[1.]
        for i in range(16):
            for a in [.5,.5,.5,0,0]:
                p,_=step(p,a,a==0)
            if not i:
                self.assertEqual(1-p[0],.125)
        self.assertAlmostEqual(1-p[0],.235,places=3)
