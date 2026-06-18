"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import api from "@/lib/api";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type AuthValues = LoginValues | RegisterValues;

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "login";

  const form = useForm<AuthValues>({
    resolver: zodResolver(isLogin ? loginSchema : registerSchema),
    defaultValues: isLogin ? { email: "", password: "" } : { username: "", email: "", password: "" },
  });

  async function onSubmit(values: AuthValues) {
    setLoading(true);
    setError(null);
    try {
      if (isLogin) {
        const response = await api.post("/api/auth/login", values);
        await login(response.data.access_token);
      } else {
        const registerValues = values as RegisterValues;
        await api.post("/api/auth/register", registerValues);
        const loginResponse = await api.post("/api/auth/login", {
          email: registerValues.email,
          password: registerValues.password,
        });
        await login(loginResponse.data.access_token);
      }
    } catch (err) {
      const detail =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : null;
      setError(detail || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-white/80 bg-white/95 shadow-soft backdrop-blur">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex size-11 items-center justify-center rounded-md bg-ink text-white shadow-panel">
            <Sparkles className="size-5 text-accent" />
          </div>
          {!isLogin && <Badge>2 free credits</Badge>}
        </div>
        <div>
          <CardTitle className="text-2xl font-black tracking-tight">{isLogin ? "Welcome back to the studio" : "Create your thumbnail studio"}</CardTitle>
          <CardDescription className="mt-2 text-base">
            {isLogin ? "Log in to keep generating and downloading thumbnail sets." : "Start with 2 credits. Each credit generates 3 thumbnail directions."}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {!isLogin && (
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Creator name</FormLabel>
                    <FormControl>
                      <Input placeholder="creatorname" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="you@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="********" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error && <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-bold text-destructive">{error}</div>}
            <Button type="submit" className="h-11 w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? "Processing..." : isLogin ? "Log in" : "Start creating"}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="justify-center border-t bg-muted/30 px-6 py-4">
        <p className="text-sm text-muted-foreground">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <Link href={isLogin ? "/auth/register" : "/auth/login"} className="font-bold text-primary hover:underline">
            {isLogin ? "Start free" : "Log in"}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
