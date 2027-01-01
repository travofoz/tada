"use client";

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { 
  Hash, 
  Send, 
  Smile, 
  Paperclip,
  MoreVertical,
  Users,
  Settings,
  VolumeX,
  Volume2,
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  Reply
} from 'lucide-react';
import { websocketAPI } from '@/lib/websocket/client';
import { formatDistanceToNow } from 'date-fns';

const channelTypeIcons = {
  text: Hash,
  announcement: VolumeX,
  voice: Volume2,
  private: Users
};

export function ChatInterface({ teamSlug }) {
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [typing, setTyping] = useState([]);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [hoveredMessage, setHoveredMessage] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (teamSlug) {
      fetchChannels();
    }
  }, [teamSlug]);

  useEffect(() => {
    if (activeChannel) {
      fetchMessages();
      
      // Setup real-time listeners
      websocketAPI.onMessagePosted?.((data) => {
        if (data.channelId === activeChannel.id) {
          setMessages(prev => [...prev, data.message]);
          scrollToBottom();
        }
      });

      websocketAPI.onUserTyping?.((data) => {
        if (data.channelId === activeChannel.id) {
          setTyping(prev => {
            const filtered = prev.filter(t => t.userId !== data.userId);
            if (data.isTyping) {
              return [...filtered, { userId: data.userId, userName: data.userName }];
            }
            return filtered;
          });

          // Clear typing indicator after 3 seconds
          setTimeout(() => {
            setTyping(prev => prev.filter(t => t.userId !== data.userId));
          }, 3000);
        }
      });
    }
  }, [activeChannel]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchChannels = async () => {
    try {
      const response = await fetch(`/api/teams/${teamSlug}/channels`);
      if (response.ok) {
        const data = await response.json();
        setChannels(data.channels || []);
        
        // Auto-select first channel
        if (data.channels?.length > 0 && !activeChannel) {
          setActiveChannel(data.channels[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching channels:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!activeChannel) return;

    try {
      const response = await fetch(`/api/channels/${activeChannel.id}/messages`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !activeChannel) return;

    const messageContent = message;
    setMessage(''); // Clear immediately for better UX

    try {
      const response = await fetch(`/api/channels/${activeChannel.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: messageContent })
      });

      if (!response.ok) {
        // Re-add message on failure
        setMessage(messageContent);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessage(messageContent);
    }
  };

  const handleTyping = () => {
    websocketAPI.startTyping?.(activeChannel?.id, teamSlug);
    
    // Stop typing after 1 second of no activity
    clearTimeout(handleTyping.timeout);
    handleTyping.timeout = setTimeout(() => {
      websocketAPI.stopTyping?.(activeChannel?.id, teamSlug);
    }, 1000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  };

  const groupMessagesByDay = (messages) => {
    const groups = [];
    let currentGroup = null;

    messages.forEach(message => {
      const messageDate = new Date(message.created_at).toDateString();
      
      if (!currentGroup || currentGroup.date !== messageDate) {
        currentGroup = {
          date: messageDate,
          messages: []
        };
        groups.push(currentGroup);
      }
      
      currentGroup.messages.push(message);
    });

    return groups;
  };

  const addReaction = async (messageId, emoji) => {
    try {
      await fetch(`/api/messages/${messageId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji })
      });
      fetchMessages(); // Refresh messages to show reactions
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  };

  const startEditing = (message) => {
    setEditingMessage(message.id);
    setEditContent(message.content);
  };

  const cancelEditing = () => {
    setEditingMessage(null);
    setEditContent('');
  };

  const saveEdit = async (messageId) => {
    try {
      await fetch(`/api/messages/${messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent })
      });
      setEditingMessage(null);
      setEditContent('');
      fetchMessages(); // Refresh messages
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  };

  const deleteMessage = async (messageId) => {
    if (!confirm('Delete this message? This cannot be undone.')) return;
    
    try {
      await fetch(`/api/messages/${messageId}`, {
        method: 'DELETE'
      });
      fetchMessages(); // Refresh messages
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
  };

  const commonReactions = ['👍', '❤️', '😂', '😮', '😢', '😠'];

  const handleKeyPress = (e, messageId) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveEdit(messageId);
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  };

  if (loading) {
    return (
      <Card className="h-96">
        <CardContent className="pt-6 flex items-center justify-center h-full">
          <div>Loading chat...</div>
        </CardContent>
      </Card>
    );
  }

  const messageGroups = groupMessagesByDay(messages);

  return (
    <div className="flex h-[32rem] flex-col overflow-hidden rounded-lg border md:h-96 md:flex-row">
      {/* Channels Sidebar */}
      <div className="w-full shrink-0 border-b bg-muted/30 md:w-60 md:border-b-0 md:border-r">
        <div className="p-3 border-b">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">Channels</h3>
            <Button size="sm" variant="ghost">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <ScrollArea className="h-auto max-h-36 md:h-80 md:max-h-none">
          <div className="flex gap-1 overflow-x-auto p-2 md:block md:space-y-1">
            {channels.map(channel => {
              const Icon = channelTypeIcons[channel.type] || Hash;
              const isActive = activeChannel?.id === channel.id;
              
              return (
                <button
                  key={channel.id}
                  onClick={() => setActiveChannel(channel)}
                  className={`flex w-auto shrink-0 items-center gap-2 rounded px-2 py-2 text-sm transition-colors md:w-full ${
                    isActive 
                      ? 'bg-primary text-primary-foreground' 
                      : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="whitespace-nowrap">{channel.name}</span>
                  {channel.type === 'private' && (
                    <Users className="w-3 h-3 ml-auto" />
                  )}
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className="flex min-h-0 flex-1 flex-col">
        {activeChannel ? (
          <>
            {/* Channel Header */}
            <div className="flex items-center justify-between gap-2 border-b p-3">
              <div className="flex min-w-0 items-center gap-2">
                {(() => {
                  const Icon = channelTypeIcons[activeChannel.type] || Hash;
                  return <Icon className="w-5 h-5" />;
                })()}
                <h2 className="font-semibold">{activeChannel.name}</h2>
                {activeChannel.description && (
                  <span className="hidden truncate text-sm text-muted-foreground sm:inline">
                    • {activeChannel.description}
                  </span>
                )}
              </div>
              <Button size="sm" variant="ghost">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-3">
              <div className="space-y-4">
                {messageGroups.map(group => (
                  <div key={group.date}>
                    <div className="flex items-center gap-2 my-4">
                      <Separator className="flex-1" />
                      <Badge variant="outline" className="text-xs">
                        {group.date === new Date().toDateString() ? 'Today' : group.date}
                      </Badge>
                      <Separator className="flex-1" />
                    </div>

                    {group.messages.map(msg => (
                      <div 
                        key={msg.id} 
                        className="flex gap-3 group hover:bg-muted/50 p-2 rounded relative"
                        onMouseEnter={() => setHoveredMessage(msg.id)}
                        onMouseLeave={() => setHoveredMessage(null)}
                      >
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs">
                            {getInitials(msg.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm">{msg.user_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatTime(msg.created_at)}
                            </span>
                            {msg.edited_at && (
                              <Badge variant="outline" className="text-xs">
                                edited
                              </Badge>
                            )}
                          </div>
                          
                          {/* Message Content or Edit Form */}
                          {editingMessage === msg.id ? (
                            <div className="mt-1">
                              <Textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                onKeyDown={(e) => handleKeyPress(e, msg.id)}
                                className="min-h-[2.5rem] resize-none text-sm"
                                autoFocus
                              />
                              <div className="flex gap-2 mt-2">
                                <Button size="sm" onClick={() => saveEdit(msg.id)}>
                                  <Check className="w-3 h-3 mr-1" />
                                  Save
                                </Button>
                                <Button size="sm" variant="ghost" onClick={cancelEditing}>
                                  <X className="w-3 h-3 mr-1" />
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm mt-1">
                              {msg.content}
                            </div>
                          )}
                          
                          {/* Reactions */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className="flex gap-1 mt-2">
                              {Object.entries(
                                msg.reactions.reduce((acc, reaction) => {
                                  acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
                                  return acc;
                                }, {})
                              ).map(([emoji, count]) => (
                                <Button
                                  key={emoji}
                                  variant="outline"
                                  size="sm"
                                  className="h-6 px-2 text-xs hover:bg-muted"
                                  onClick={() => addReaction(msg.id, emoji)}
                                >
                                  {emoji} {count}
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Message Actions (visible on hover) */}
                        {hoveredMessage === msg.id && editingMessage !== msg.id && (
                          <div className="absolute -top-2 right-4 bg-background border rounded-md shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="flex">
                              {/* Quick Reactions */}
                              {commonReactions.slice(0, 3).map(emoji => (
                                <Button
                                  key={emoji}
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => addReaction(msg.id, emoji)}
                                  title={`React with ${emoji}`}
                                >
                                  {emoji}
                                </Button>
                              ))}

                              {/* More Actions */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => startEditing(msg)}>
                                    <Edit className="w-4 h-4 mr-2" />
                                    Edit message
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Reply className="w-4 h-4 mr-2" />
                                    Reply
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => deleteMessage(msg.id)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete message
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}

                {/* Typing Indicators */}
                {typing.length > 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce delay-100" />
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce delay-200" />
                    </div>
                    {typing.map(t => t.userName).join(', ')} 
                    {typing.length === 1 ? ' is' : ' are'} typing...
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="p-3 border-t">
              <form onSubmit={sendMessage} className="flex gap-2">
                <Input
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    handleTyping();
                  }}
                  placeholder={`Message #${activeChannel.name}`}
                  className="flex-1"
                />
                <Button size="sm" variant="ghost">
                  <Paperclip className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  <Smile className="w-4 h-4" />
                </Button>
                <Button type="submit" size="sm" disabled={!message.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            {channels.length === 0 ? (
              <div className="text-center">
                <Hash className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No channels available</p>
              </div>
            ) : (
              <div className="text-center">
                <Hash className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Select a channel to start chatting</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}