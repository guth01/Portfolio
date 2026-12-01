import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactFormSchema, type ContactFormValues } from "@shared/contact";
import type { ContactResponse } from "@shared/contact";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export function ContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", phone: "", message: "" },
  });

  async function onSubmit(data: ContactFormValues) {
    setSubmitting(true);
    try {
      const payload = {
        name: data.name.trim(),
        email: data.email.trim(),
        message: data.message.trim(),
        ...(data.phone?.trim() ? { phone: data.phone.trim() } : {}),
      };
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ContactResponse;
      if (!res.ok || !json.ok) {
        const firstField = json.fieldErrors && Object.values(json.fieldErrors).flat()[0];
        toast.error(firstField || json.error || "Could not send message");
        return;
      }
      toast.success(json.message ?? "Message sent.");
      reset();
    } catch {
      toast.error("Network error. Try again or email me directly.");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass =
    "h-11 bg-portfolio-bg text-portfolio-white placeholder:text-portfolio-muted";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="contact-name" className="text-sm">
          Name
        </Label>
        <Input id="contact-name" autoComplete="name" className={cn(fieldClass)} {...register("name")} />
        {errors.name && <p className="text-sm text-portfolio-accent">{errors.name.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contact-email" className="text-sm">
            Email
          </Label>
          <Input
            id="contact-email"
            type="email"
            autoComplete="email"
            className={cn(fieldClass)}
            {...register("email")}
          />
          {errors.email && <p className="text-sm text-portfolio-accent">{errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-phone" className="text-sm">
            Phone <span className="text-portfolio-muted">(optional)</span>
          </Label>
          <Input
            id="contact-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91"
            className={cn(fieldClass)}
            {...register("phone")}
          />
          {errors.phone && <p className="text-sm text-portfolio-accent">{errors.phone.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message" className="text-sm">
          Message
        </Label>
        <Textarea
          id="contact-message"
          rows={6}
          className={cn(fieldClass, "h-auto min-h-36 resize-y")}
          placeholder="Your project, role or question"
          {...register("message")}
        />
        {errors.message && <p className="text-sm text-portfolio-accent">{errors.message.message}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary h-11 w-full px-5 sm:w-auto"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending…
          </>
        ) : (
          "Send message"
        )}
      </button>
    </form>
  );
}
