import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Plus, Search, Filter, Calendar, Folder } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { collection, query, where, getDocs, addDoc, doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { cn } from '../lib/utils';

export default function Projects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newPriority, setNewPriority] = useState('medium');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      
      const q = query(collection(db, 'projectMembers'), where('userId', '==', user.uid));
      const membershipsSnapshot = await getDocs(q);
      const projectIds = membershipsSnapshot.docs.map(d => d.data().projectId);
      
      let fetchedProjects: any[] = [];
      if (projectIds.length > 0) {
        // In a real app we'd query by IDs or do multiple fetches
        const pQuery = collection(db, 'projects');
        const pSnapshot = await getDocs(pQuery);
        fetchedProjects = pSnapshot.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter((p: any) => projectIds.includes(p.id) || p.createdBy === user.uid);
      } else {
        // Fetch created ones
        const pQuery = query(collection(db, 'projects'), where('createdBy', '==', user.uid));
        const pSnapshot = await getDocs(pQuery);
        fetchedProjects = pSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      }
      
      setProjects(fetchedProjects);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = auth.currentUser;
      if (!user) return;
      
      const projectDoc = await addDoc(collection(db, 'projects'), {
        name: newName,
        description: newDesc,
        deadline: newDeadline,
        priority: newPriority,
        status: 'active',
        createdBy: user.uid,
        createdAt: new Date().toISOString()
      });
      
      await addDoc(collection(db, 'projectMembers'), {
        projectId: projectDoc.id,
        userId: user.uid,
        role: 'admin',
        joinedAt: new Date().toISOString()
      });

      toast.success('Project created!');
      setIsDialogOpen(false);
      setNewName('');
      setNewDesc('');
      setNewDeadline('');
      fetchProjects();
    } catch (err: any) {
      toast.error('Failed to create project');
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-amber-100 text-amber-700';
      case 'low': return 'bg-green-100 text-green-700';
      default: return 'bg-neutral-100 text-neutral-700';
    }
  };

  if (loading) return <div>Loading projects...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-neutral-500 mt-1">Manage and collaborate on your team projects.</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger render={<Button className="w-full md:w-auto" />}>
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
              <DialogDescription>Add a new project to start collaborating with your team.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name</Label>
                <Input id="name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Description</Label>
                <textarea 
                  id="desc" 
                  className="w-full p-2 border border-neutral-200 rounded-md text-sm min-h-[100px]" 
                  value={newDesc} 
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <select 
                    id="priority" 
                    className="w-full p-2 border border-neutral-200 rounded-md text-sm"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input id="deadline" type="date" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Create Project</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <Input 
            placeholder="Search projects..." 
            className="pl-9" 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
          />
        </div>
        <Button variant="outline" size="icon">
          <Filter className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <Link key={project.id} to={`/projects/${project.id}`}>
            <Card className="h-full border-neutral-200 hover:border-neutral-900 transition-colors group">
              <CardHeader>
                <div className="flex items-center justify-between mb-2">
                  <Badge className={cn("capitalize", getPriorityColor(project.priority))}>
                    {project.priority}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {project.status || 'active'}
                  </Badge>
                </div>
                <CardTitle className="group-hover:text-neutral-900">{project.name}</CardTitle>
                <CardDescription className="line-clamp-2">{project.description || 'No description provided.'}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-neutral-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{project.deadline ? format(new Date(project.deadline), 'MMM d, yyyy') : 'No deadline'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filteredProjects.length === 0 && (
        <div className="text-center py-20 border-2 border-dashed border-neutral-200 rounded-lg">
          <Folder className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium">No projects found</h3>
          <p className="text-neutral-500 mt-2">Create a new project to get started.</p>
        </div>
      )}
    </div>
  );
}
