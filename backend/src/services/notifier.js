// email notifications through Amazon SNS (FR5).
//
// there is one SNS topic. each user who turns alerts on gets an email
// subscription with a filter policy { user_id: [their id] }, and every alert
// is published with a user_id message attribute, so SNS delivers each
// message only to the person it is about. SNS emails the user a
// confirmation link before the first alert.
//
// the memory notifier has the same interface and is used in local
// development and tests, so nothing is sent to AWS
const {
  GetSubscriptionAttributesCommand,
  PublishCommand,
  SNSClient,
  SubscribeCommand,
  UnsubscribeCommand,
} = require('@aws-sdk/client-sns');

function createSnsNotifier({ topicArn, region }, client = new SNSClient({ region })) {
  return {
    configured: true,

    async subscribe(userId, email) {
      const result = await client.send(
        new SubscribeCommand({
          TopicArn: topicArn,
          Protocol: 'email',
          Endpoint: email,
          ReturnSubscriptionArn: true,
          Attributes: { FilterPolicy: JSON.stringify({ user_id: [userId] }) },
        }),
      );
      return result.SubscriptionArn;
    },

    async unsubscribe(subscriptionArn) {
      if (!subscriptionArn?.startsWith('arn:')) return;
      try {
        await client.send(new UnsubscribeCommand({ SubscriptionArn: subscriptionArn }));
      } catch (err) {
        // a subscription that was never confirmed can't be removed; SNS deletes it after 3 days
        if (err.name !== 'InvalidParameterException' && err.name !== 'NotFoundException') throw err;
      }
    },

    // "pending" until the user clicks the link in the confirmation email, then "confirmed"
    async status(subscriptionArn) {
      if (!subscriptionArn?.startsWith('arn:')) return 'none';
      try {
        const { Attributes } = await client.send(
          new GetSubscriptionAttributesCommand({ SubscriptionArn: subscriptionArn }),
        );
        return Attributes.PendingConfirmation === 'true' ? 'pending' : 'confirmed';
      } catch (err) {
        if (err.name === 'NotFoundException' || err.name === 'InvalidParameterException') return 'none';
        throw err;
      }
    },

    async publish(userId, subject, message) {
      await client.send(
        new PublishCommand({
          TopicArn: topicArn,
          Subject: subject.slice(0, 100),
          Message: message,
          MessageAttributes: { user_id: { DataType: 'String', StringValue: userId } },
        }),
      );
    },
  };
}

function createMemoryNotifier() {
  const subscriptions = new Map();
  const sent = [];
  return {
    configured: true,
    sent,
    subscriptions,
    async subscribe(userId, email) {
      const arn = `arn:local:sns:alerts:${userId}`;
      subscriptions.set(arn, { userId, email });
      return arn;
    },
    async unsubscribe(arn) {
      subscriptions.delete(arn);
    },
    async status(arn) {
      return subscriptions.has(arn) ? 'confirmed' : 'none';
    },
    async publish(userId, subject, message) {
      sent.push({ userId, subject, message });
    },
  };
}

// used when no SNS topic is configured: alerts are switched off with a clear message
const disabledNotifier = { configured: false };

function createNotifier(config) {
  if (config.authMode === 'local' && !config.snsTopicArn) return createMemoryNotifier();
  if (!config.snsTopicArn) return disabledNotifier;
  return createSnsNotifier({ topicArn: config.snsTopicArn, region: config.awsRegion });
}

module.exports = { createSnsNotifier, createMemoryNotifier, createNotifier, disabledNotifier };
