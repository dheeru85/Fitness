import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Save, Target } from 'lucide-react';

interface UserProfile {
  daily_calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
  height_cm?: number;
  activity_level: string;
}

const Goals = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>({
    daily_calorie_goal: 2000,
    protein_goal: 150,
    carbs_goal: 250,
    fat_goal: 65,
    height_cm: 170,
    activity_level: 'sedentary'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (data && !error) {
      setProfile({
        daily_calorie_goal: data.daily_calorie_goal || 2000,
        protein_goal: data.protein_goal || 150,
        carbs_goal: data.carbs_goal || 250,
        fat_goal: data.fat_goal || 65,
        height_cm: data.height_cm || 170,
        activity_level: data.activity_level || 'sedentary'
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          daily_calorie_goal: profile.daily_calorie_goal,
          protein_goal: profile.protein_goal,
          carbs_goal: profile.carbs_goal,
          fat_goal: profile.fat_goal,
          height_cm: profile.height_cm,
          activity_level: profile.activity_level
        });

      if (error) throw error;

      toast({
        title: "Goals updated successfully!",
        description: "Your nutrition goals have been saved."
      });
    } catch (error) {
      toast({
        title: "Failed to update goals",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const calculateRecommendedCalories = () => {
    if (!profile.height_cm) return 2000;
    
    // Simplified BMR calculation (Mifflin-St Jeor equation approximation)
    // This is a basic estimation - real apps would ask for weight, age, gender
    const bmr = 1500 + (profile.height_cm - 160) * 10;
    
    const activityMultipliers = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extremely_active: 1.9
    };
    
    return Math.round(bmr * (activityMultipliers[profile.activity_level as keyof typeof activityMultipliers] || 1.2));
  };

  const suggestOptimalMacros = () => {
    const calories = profile.daily_calorie_goal;
    return {
      protein: Math.round(calories * 0.25 / 4), // 25% of calories, 4 cal/g
      carbs: Math.round(calories * 0.45 / 4),   // 45% of calories, 4 cal/g  
      fat: Math.round(calories * 0.30 / 9)      // 30% of calories, 9 cal/g
    };
  };

  const recommended = suggestOptimalMacros();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="text-center">Loading your goals...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Your Goals</h1>
        <p className="text-muted-foreground">Set your daily nutrition targets</p>
      </div>

      {/* Basic Info */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="h-5 w-5" />
            <span>Basic Information</span>
          </CardTitle>
          <CardDescription>Tell us about yourself to get better recommendations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                value={profile.height_cm || ''}
                onChange={(e) => setProfile({ ...profile, height_cm: Number(e.target.value) })}
                placeholder="170"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="activity">Activity Level</Label>
              <Select value={profile.activity_level} onValueChange={(value) => setProfile({ ...profile, activity_level: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary (office job, no exercise)</SelectItem>
                  <SelectItem value="lightly_active">Lightly Active (light exercise 1-3 days/week)</SelectItem>
                  <SelectItem value="moderately_active">Moderately Active (moderate exercise 3-5 days/week)</SelectItem>
                  <SelectItem value="very_active">Very Active (hard exercise 6-7 days/week)</SelectItem>
                  <SelectItem value="extremely_active">Extremely Active (physical job + exercise)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm">
              <strong>Recommended daily calories:</strong> {calculateRecommendedCalories()} cal
              <br />
              <span className="text-muted-foreground text-xs">
                Based on your height and activity level. Adjust as needed for your goals.
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Calorie Goal */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Daily Calorie Goal</CardTitle>
          <CardDescription>Your target calories per day</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="calories">Calories</Label>
            <Input
              id="calories"
              type="number"
              value={profile.daily_calorie_goal}
              onChange={(e) => setProfile({ ...profile, daily_calorie_goal: Number(e.target.value) })}
              min="1000"
              max="5000"
            />
          </div>
        </CardContent>
      </Card>

      {/* Macronutrient Goals */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Macronutrient Goals</CardTitle>
          <CardDescription>Set your daily targets for protein, carbs, and fat</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="protein">Protein (g)</Label>
              <Input
                id="protein"
                type="number"
                value={profile.protein_goal}
                onChange={(e) => setProfile({ ...profile, protein_goal: Number(e.target.value) })}
                min="0"
              />
              <p className="text-xs text-muted-foreground">Suggested: {recommended.protein}g</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="carbs">Carbohydrates (g)</Label>
              <Input
                id="carbs"
                type="number"
                value={profile.carbs_goal}
                onChange={(e) => setProfile({ ...profile, carbs_goal: Number(e.target.value) })}
                min="0"
              />
              <p className="text-xs text-muted-foreground">Suggested: {recommended.carbs}g</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="fat">Fat (g)</Label>
              <Input
                id="fat"
                type="number"
                value={profile.fat_goal}
                onChange={(e) => setProfile({ ...profile, fat_goal: Number(e.target.value) })}
                min="0"
              />
              <p className="text-xs text-muted-foreground">Suggested: {recommended.fat}g</p>
            </div>
          </div>
          
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Macro Distribution</h4>
            <div className="text-sm space-y-1">
              <div>Protein: {Math.round((profile.protein_goal * 4 / profile.daily_calorie_goal) * 100)}% of calories</div>
              <div>Carbs: {Math.round((profile.carbs_goal * 4 / profile.daily_calorie_goal) * 100)}% of calories</div>
              <div>Fat: {Math.round((profile.fat_goal * 9 / profile.daily_calorie_goal) * 100)}% of calories</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="w-full">
        {saving ? (
          <>
            <Save className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="mr-2 h-4 w-4" />
            Save Goals
          </>
        )}
      </Button>
    </div>
  );
};

export default Goals;