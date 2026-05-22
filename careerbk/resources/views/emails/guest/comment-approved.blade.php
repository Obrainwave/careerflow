<!DOCTYPE html>
<html>
<head>
    <title>Your comment is approved</title>
</head>
<body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
    <h2 style="color: #10b981;">Good news, {{ $comment->name }}!</h2>
    <p>Your recent comment on the post <strong>"{{ $comment->post->title }}"</strong> has been approved by our moderation team and is now live.</p>
    
    <div style="background: #f8fafc; padding: 15px; border-left: 4px solid #10b981; border-radius: 4px; margin: 20px 0;">
        <p><em>{{ $comment->content }}</em></p>
    </div>

    <p>Thank you for contributing to the conversation!</p>
</body>
</html>
