import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export const metadata = {
  title: "Terms of Service - tada",
  description: "Terms of Service for tada todo application",
}

export default function TermsOfServicePage() {
  return (
    <div 
      className="min-h-screen bg-background py-8 px-4"
      role="main"
      aria-label="Terms of service document"
      data-tool-context="legal,terms,service"
    >
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <Link href="/auth/login">
            <Button variant="ghost" className="mb-4">
              ← Back to Login
            </Button>
          </Link>
          <h1 
            className="text-4xl font-bold text-foreground mb-2"
            role="heading"
            aria-level="1"
          >
            Terms of Service
          </h1>
          <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Acceptance of Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                By accessing and using tada (&quot;the Service&quot;), you accept and agree to be bound by the terms and provision of this agreement.
              </p>
              <p>
                If you do not agree to abide by the above, please do not use this service.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Description of Service</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                tada is a personal todo list and task management application that allows users to:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Create, edit, and manage personal tasks and todo lists</li>
                <li>Organize tasks with categories and projects</li>
                <li>Customize the interface with themes</li>
                <li>Access their data across multiple devices</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. User Accounts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                To use certain features of the Service, you must register for an account. You agree to:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Provide accurate, current, and complete information</li>
                <li>Maintain and update your information to keep it accurate</li>
                <li>Maintain the security and confidentiality of your password</li>
                <li>Accept responsibility for all activities under your account</li>
                <li>Notify us immediately of any unauthorized use of your account</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Acceptable Use</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>You agree not to use the Service to:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe upon the rights of others</li>
                <li>Upload or transmit harmful, offensive, or illegal content</li>
                <li>Attempt to gain unauthorized access to the Service or other users&apos; accounts</li>
                <li>Interfere with or disrupt the Service or servers</li>
                <li>Use the Service for any commercial purpose without authorization</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>5. User Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                You retain ownership of all content you create and store in the Service. By using the Service, you grant us a limited license to:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Store and process your content to provide the Service</li>
                <li>Back up your content for data protection purposes</li>
                <li>Display your content back to you through the Service interface</li>
              </ul>
              <p>
                You are responsible for the content you create and must ensure it complies with these terms and applicable laws.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>6. Privacy and Data Protection</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                Your privacy is important to us. Our collection and use of personal information is governed by our Privacy Policy, which is incorporated into these Terms by reference.
              </p>
              <p>
                <Link href="/legal/privacy" className="text-primary hover:underline">
                  View our Privacy Policy
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>7. Service Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                We strive to provide reliable service, but cannot guarantee:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>100% uptime or continuous availability</li>
                <li>That the Service will be error-free or uninterrupted</li>
                <li>That defects will be corrected immediately</li>
              </ul>
              <p>
                We may temporarily suspend or restrict access for maintenance, updates, or other operational reasons.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>8. Limitation of Liability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                The Service is provided &quot;as is&quot; without warranties of any kind. To the maximum extent permitted by law, we disclaim all warranties and shall not be liable for:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Any indirect, incidental, or consequential damages</li>
                <li>Loss of data, profits, or business opportunities</li>
                <li>Service interruptions or delays</li>
                <li>Actions of third parties</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>9. Termination</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                Either party may terminate this agreement at any time:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>You may delete your account and stop using the Service</li>
                <li>We may suspend or terminate accounts that violate these terms</li>
                <li>We may discontinue the Service with reasonable notice</li>
              </ul>
              <p>
                Upon termination, your right to use the Service ceases immediately.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>10. Changes to Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                We may modify these Terms at any time by posting the updated terms. Your continued use of the Service after such changes constitutes acceptance of the new Terms.
              </p>
              <p>
                We encourage you to review these Terms periodically for any updates.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>11. Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                If you have any questions about these Terms of Service, please contact us through the application or visit our support documentation.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <Link href="/auth/login">
            <Button>Return to Login</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}