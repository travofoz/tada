import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export const metadata = {
  title: "Privacy Policy - tada",
  description: "Privacy Policy for tada todo application",
}

export default function PrivacyPolicyPage() {
  return (
    <div 
      className="min-h-screen bg-background py-8 px-4"
      role="main"
      aria-label="Privacy policy document"
      data-tool-context="legal,privacy,policy"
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
            Privacy Policy
          </h1>
          <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Information We Collect</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <h4 className="font-semibold mb-2">Account Information</h4>
                <p>When you create an account, we collect:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Name and email address</li>
                  <li>Password (stored securely using industry-standard hashing)</li>
                  <li>Account preferences and settings</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Usage Data</h4>
                <p>We collect information about how you use the Service:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Tasks, projects, and content you create</li>
                  <li>Theme preferences and customizations</li>
                  <li>Login times and session duration</li>
                  <li>Feature usage patterns</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Technical Information</h4>
                <p>We automatically collect certain technical information:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>IP address and general location</li>
                  <li>Browser type and version</li>
                  <li>Device type and operating system</li>
                  <li>Referral source and page views</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. How We Use Your Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>We use your information to:</p>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Service Provision</h4>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>Provide and maintain the Service</li>
                    <li>Authenticate your identity</li>
                    <li>Store and sync your tasks across devices</li>
                    <li>Remember your preferences</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Service Improvement</h4>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>Analyze usage patterns</li>
                    <li>Fix bugs and improve performance</li>
                    <li>Develop new features</li>
                    <li>Ensure security and prevent abuse</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Information Sharing and Disclosure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                <p className="font-semibold text-green-800 dark:text-green-200">
                  We do not sell, rent, or share your personal information with third parties for marketing purposes.
                </p>
              </div>
              
              <p>We may share your information only in these limited circumstances:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>Legal Requirements:</strong> When required by law, court order, or government request</li>
                <li><strong>Safety and Security:</strong> To protect our rights, property, or safety, or that of our users</li>
                <li><strong>Business Transfer:</strong> In connection with a merger, sale, or transfer of assets (with user notification)</li>
                <li><strong>Service Providers:</strong> With trusted partners who help us operate the Service (under strict confidentiality agreements)</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Data Storage and Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <h4 className="font-semibold mb-2">Security Measures</h4>
                <p>We implement industry-standard security measures:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Encryption of data in transit and at rest</li>
                  <li>Secure password hashing (bcrypt with salt rounds)</li>
                  <li>Regular security audits and updates</li>
                  <li>Access controls and authentication systems</li>
                  <li>Secure database configurations</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Data Retention</h4>
                <p>We retain your information:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>For as long as your account is active</li>
                  <li>As necessary to provide the Service</li>
                  <li>To comply with legal obligations</li>
                  <li>Until you request deletion (subject to legal requirements)</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>5. Your Privacy Rights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>You have the following rights regarding your personal information:</p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Access and Control</h4>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>View and update your account information</li>
                    <li>Download your data</li>
                    <li>Delete your account and data</li>
                    <li>Control privacy settings</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Legal Rights (where applicable)</h4>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>Right to access your data</li>
                    <li>Right to rectification</li>
                    <li>Right to erasure (&quot;right to be forgotten&quot;)</li>
                    <li>Right to data portability</li>
                  </ul>
                </div>
              </div>

              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-blue-800 dark:text-blue-200">
                  <strong>To exercise these rights,</strong> please contact us through the application settings or support documentation.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>6. Cookies and Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <h4 className="font-semibold mb-2">Essential Cookies</h4>
                <p>We use necessary cookies and similar technologies for:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Authentication and session management</li>
                  <li>Security and fraud prevention</li>
                  <li>Theme preferences and settings</li>
                  <li>Basic functionality of the Service</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Analytics</h4>
                <p>We may use analytics to understand how users interact with our Service, but we:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Anonymize personal identifiers</li>
                  <li>Focus on aggregated usage patterns</li>
                  <li>Do not track users across other websites</li>
                  <li>Respect your browser&apos;s Do Not Track settings</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>7. Children&apos;s Privacy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                Our Service is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13.
              </p>
              <p>
                If you are a parent or guardian and believe your child has provided us with personal information, please contact us so we can delete such information.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>8. International Data Transfers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                Your information may be transferred to and processed in countries other than your country of residence. When we do transfer data internationally, we ensure appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>9. Changes to This Privacy Policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                We may update this Privacy Policy from time to time. When we make material changes, we will:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Update the &quot;Last updated&quot; date at the top of this policy</li>
                <li>Notify you through the Service or by email</li>
                <li>Give you the opportunity to review changes before they take effect</li>
              </ul>
              <p>
                Your continued use of the Service after changes become effective constitutes acceptance of the updated Privacy Policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>10. Contact Us</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                If you have any questions about this Privacy Policy or our privacy practices, please contact us through:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>The application&apos;s support or settings section</li>
                <li>Our support documentation</li>
                <li>The feedback mechanisms provided in the Service</li>
              </ul>
              <p>
                We will respond to your privacy-related inquiries and requests in a timely manner.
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