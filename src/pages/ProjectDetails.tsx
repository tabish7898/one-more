import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Plus, Users, CheckCircle2, Circle, Clock, Trash2, Edit, UserPlus, MoreVertical } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { doc, getDoc, collection, query, where, getDocs, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  
  // Task state
  const [tasks, setTasks] = useState<any[]>([]);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  useEffect(() => {
    fetchProjectAndTasks();
    fetchUsers();
  }, [id]);

  const fetchUsers = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'users'));
      const fetchedUsers = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setUsers(fetchedUsers);
    } catch (err) {
      console.error("Failed to fetch users");
    }
  };

  const fetchProjectAndTasks = async () => {
    try {
      if (!id) return;
      const docRef = doc(db, 'projects', id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProject(docSnap.data());
      } else {
        toast.error('Project not found');
        navigate('/projects');
        return;
      }

      const q = query(collection(db, 'tasks'), where('projectId', '==', id));
      const querySnapshot = await getDocs(q);
      const fetchedTasks = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setTasks(fetchedTasks);

    } catch (err) {
      console.error(err);
      toast.error('Failed to load project details');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'tasks'), {
        title: taskTitle,
        description: taskDesc,
        priority: taskPriority,
        dueDate: taskDueDate,
        assigneeId: taskAssignee || null,
        projectId: id,
        status: 'todo',
        createdBy: auth.currentUser?.uid,
        createdAt: new Date().toISOString()
      });
      toast.success('Task created!');
      setIsTaskDialogOpen(false);
      resetTaskForm();
      fetchProjectAndTasks();
    } catch (err) {
      toast.error('Failed to create task');
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: string) => {
    try {
      await updateDoc(doc(db, 'tasks', taskId), { status });
      toast.success('Task status updated');
      fetchProjectAndTasks();
    } catch (err) {
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
      toast.success('Task deleted');
      fetchProjectAndTasks();
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  const resetTaskForm = () => {
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('medium');
    setTaskDueDate('');
    setTaskAssignee('');
  };

  if (loading) return <div>Loading project details...</div>;

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-amber-100 text-amber-700';
      case 'low': return 'bg-green-100 text-green-700';
      default: return 'bg-neutral-100 text-neutral-700';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge className={getPriorityColor(project.priority)}>{project.priority}</Badge>
            <Badge variant="outline">{project.status}</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
          <p className="text-neutral-500 mt-1 max-w-2xl">{project.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
            <DialogTrigger render={<Button />}>
              <Plus className="w-4 h-4 mr-2" />
              New Task
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create Task</DialogTitle>
                <DialogDescription>Structure the work by creating a new task.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateTask} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="taskTitle">Task Title</Label>
                  <Input id="taskTitle" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taskDesc">Description</Label>
                  <textarea 
                    id="taskDesc" 
                    className="w-full p-2 border border-neutral-200 rounded-md text-sm min-h-[80px]" 
                    value={taskDesc} 
                    onChange={(e) => setTaskDesc(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="taskPriority">Priority</Label>
                    <select 
                      id="taskPriority" 
                      className="w-full p-2 border border-neutral-200 rounded-md text-sm"
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="taskAssignee">Assignee</Label>
                    <select 
                      id="taskAssignee" 
                      className="w-full p-2 border border-neutral-200 rounded-md text-sm"
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.name || u.email || 'Unnamed'}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taskDueDate">Due Date</Label>
                  <Input id="taskDueDate" type="date" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} />
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full">Create Task</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="tasks" className="w-full">
        <TabsList className="bg-transparent border-b border-neutral-200 w-full justify-start rounded-none h-auto p-0 gap-8">
          <TabsTrigger value="tasks" className="rounded-none border-b-2 border-transparent data-[state=active]:border-neutral-900 data-[state=active]:bg-transparent px-0 py-2">Tasks</TabsTrigger>
        </TabsList>
        
        <TabsContent value="tasks" className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {['todo', 'in_progress', 'completed'].map((status) => (
              <div key={status} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold capitalize flex items-center gap-2">
                    {status === 'todo' && <Circle className="w-4 h-4 text-neutral-400" />}
                    {status === 'in_progress' && <Clock className="w-4 h-4 text-amber-500" />}
                    {status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                    {status.replace('_', ' ')}
                  </h3>
                  <Badge variant="neutral" className="bg-neutral-100">{tasks.filter(t => t.status === status).length}</Badge>
                </div>
                
                <div className="space-y-3">
                  {tasks.filter(t => t.status === status).map((task) => (
                    <Card key={task.id} className="border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-sm font-semibold">{task.title}</CardTitle>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteTask(task.id)}>
                              <Trash2 className="w-3 h-3 text-neutral-400 hover:text-red-500" />
                            </Button>
                          </div>
                        </div>
                        <Badge className={cn("text-[10px] h-4 mt-1", getPriorityColor(task.priority))}>{task.priority}</Badge>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 text-xs text-neutral-500">
                        <p className="line-clamp-2 mb-3">{task.description}</p>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{task.dueDate ? format(new Date(task.dueDate), 'MMM d') : 'No date'}</span>
                          </div>
                          {task.assigneeId && (
                            <div className="flex items-center gap-1 bg-neutral-100 px-2 py-0.5 rounded text-[10px]">
                              <Users className="w-3 h-3" />
                              <span className="truncate max-w-[80px]">
                                {users.find(u => u.id === task.assigneeId)?.name || 'Unknown'}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="mt-4 flex gap-2">
                          {status !== 'todo' && (
                            <Button variant="outline" size="sm" className="h-7 text-[10px] flex-1" onClick={() => handleUpdateTaskStatus(task.id, status === 'completed' ? 'in_progress' : 'todo')}>
                              Move Back
                            </Button>
                          )}
                          {status !== 'completed' && (
                            <Button variant="outline" size="sm" className="h-7 text-[10px] flex-1" onClick={() => handleUpdateTaskStatus(task.id, status === 'todo' ? 'in_progress' : 'completed')}>
                              {status === 'todo' ? 'Start' : 'Complete'}
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {tasks.filter(t => t.status === status).length === 0 && (
                    <div className="border-2 border-dashed border-neutral-100 rounded-lg p-8 text-center text-xs text-neutral-400">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
